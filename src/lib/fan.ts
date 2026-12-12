import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { rewardToken, sha256hex } from "@/lib/reward-token";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type {
  CampaignStatus,
  GameSessionStatus,
  SubmitGameResult,
  SubmitRewardStatus,
  Team,
  UUID,
} from "@/lib/types";

/** Route ids (campaignId, sessionId): any 8-4-4-4-12 hex, so a malformed id is a 404, not a SQL error. */
export const idSchema = z.guid();
/** Device id from the phone's localStorage. */
export const deviceIdSchema = z.string().trim().min(1).max(128);

export interface CampaignRow {
  id: UUID;
  name: string;
  description: string;
  instructions: string;
  status: CampaignStatus;
  reward_title: string;
  reward_score_threshold: number;
  reward_stock: number | null;
  reward_age_restricted: boolean;
  reward_expires_at: string | null;
  sponsors: { name: string; logo_url: string | null } | null;
}

const CAMPAIGN_COLUMNS =
  "id,name,description,instructions,status,reward_title,reward_score_threshold,reward_stock," +
  "reward_age_restricted,reward_expires_at,sponsors(name,logo_url)";

export async function loadCampaign(campaignId: string): Promise<CampaignRow | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("campaigns")
    .select(CAMPAIGN_COLUMNS)
    .eq("id", campaignId)
    .maybeSingle();
  if (error) throw new Error(`load campaign: ${error.message}`);
  return data as CampaignRow | null;
}

export interface SessionRow {
  id: UUID;
  campaign_id: UUID;
  participant_id: UUID;
  score: number;
  status: GameSessionStatus;
  team: Team | null;
  started_at: string;
  completed_at: string | null;
}

export const SESSION_COLUMNS = "id,campaign_id,participant_id,score,status,team,started_at,completed_at";

interface RankingRow {
  id: UUID;
  team: Team | null;
  score: number;
  status: GameSessionStatus;
  started_at: string;
  completed_at: string | null;
  participants: { display_name: string | null } | null;
}

const PAGE = 1000;

function duration(s: RankingRow): number {
  return Date.parse(s.completed_at!) - Date.parse(s.started_at);
}

/** Leaderboard order: score desc, duration (server time) asc, completed_at asc; id last for a total order. */
function compareRanking(a: RankingRow, b: RankingRow): number {
  return (
    b.score - a.score ||
    duration(a) - duration(b) ||
    Date.parse(a.completed_at!) - Date.parse(b.completed_at!) ||
    a.id.localeCompare(b.id)
  );
}

/** Every session of a campaign, and the completed ones in leaderboard order. */
export async function loadRanking(campaignId: string): Promise<{ all: RankingRow[]; ranked: RankingRow[] }> {
  const db = getSupabaseAdmin();
  const all: RankingRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("game_sessions")
      .select("id,team,score,status,started_at,completed_at,participants(display_name)")
      .eq("campaign_id", campaignId)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`load ranking: ${error.message}`);
    all.push(...(data as unknown as RankingRow[]));
    if (data.length < PAGE) break;
  }
  const ranked = all.filter((s) => s.status === "completed" && s.completed_at).sort(compareRanking);
  return { all, ranked };
}

export function labelOf(row: { participants: { display_name: string | null } | null }): string {
  return row.participants?.display_name ?? "Fan";
}

/**
 * The submit result for a COMPLETED session. Join (for a completed session) and every
 * repeated submit return exactly this. issue_reward is idempotent (one reward per session),
 * so calling it here also recovers a reward that a crashed first submit never issued.
 */
export async function buildSubmitResult(
  campaign: CampaignRow,
  session: SessionRow,
  playerLabel: string,
): Promise<SubmitGameResult> {
  let rewardStatus: SubmitRewardStatus = "not_qualified";
  let reward: SubmitGameResult["reward"] = null;

  if (session.score >= campaign.reward_score_threshold) {
    const newRewardId = randomUUID();
    const { data, error } = await getSupabaseAdmin().rpc("issue_reward", {
      p_reward_id: newRewardId,
      p_game_session_id: session.id,
      p_campaign_id: campaign.id,
      p_participant_id: session.participant_id,
      p_token_hash: sha256hex(rewardToken(newRewardId)),
    });
    const row = error ? undefined : (data as { result: string; reward_id: UUID | null }[] | null)?.[0];

    let rewardId: UUID | null = null;
    if ((row?.result === "issued" || row?.result === "already_issued") && row.reward_id) {
      rewardId = row.reward_id;
    } else {
      // issue_reward checks for an existing reward BEFORE it locks the campaign row, so a
      // concurrent call for this same session (retry, join + submit) can issue it in between:
      // we then see out_of_stock (last unit taken by our own twin) or a unique violation.
      // The reward row is the truth: if it exists, this session has its reward.
      const { data: existing, error: readError } = await getSupabaseAdmin()
        .from("rewards")
        .select("id")
        .eq("game_session_id", session.id)
        .maybeSingle();
      if (readError) throw new Error(`reward lookup: ${readError.message}`);
      if (existing) rewardId = existing.id as UUID;
      else if (row?.result === "out_of_stock") rewardStatus = "out_of_stock";
      else throw new Error(`issue_reward: ${error?.message ?? row?.result ?? "no result"}`);
    }

    if (rewardId) {
      rewardStatus = "issued";
      reward = {
        title: campaign.reward_title,
        token: rewardToken(rewardId),
        ageRestricted: campaign.reward_age_restricted,
        expiresAt: campaign.reward_expires_at,
      };
    }
  }

  const { ranked } = await loadRanking(campaign.id);
  const rank = ranked.findIndex((s) => s.id === session.id) + 1;

  return {
    sessionId: session.id,
    status: "completed",
    playerLabel,
    score: session.score,
    rank,
    rewardStatus,
    reward,
  };
}

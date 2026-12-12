import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api-response";
import {
  SESSION_COLUMNS,
  buildSubmitResult,
  deviceIdSchema,
  idSchema,
  loadCampaign,
  type SessionRow,
} from "@/lib/fan";
import { playerLabel } from "@/lib/player-label";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { JoinCampaignResult, PublicQuestion, Team } from "@/lib/types";

const JoinSchema = z.object({ anonymousSessionId: deviceIdSchema });

/**
 * One participant per device. Idempotent and safe under concurrent retries:
 * read, insert with ON CONFLICT DO NOTHING, read again.
 */
async function ensureParticipant(deviceId: string): Promise<{ id: string; label: string }> {
  const db = getSupabaseAdmin();
  const find = async () => {
    const { data, error } = await db
      .from("participants")
      .select("id,display_name")
      .eq("anonymous_session_id", deviceId)
      .maybeSingle();
    if (error) throw new Error(`participant: ${error.message}`);
    return data as { id: string; display_name: string | null } | null;
  };

  let row = await find();
  if (!row) {
    const { error } = await db
      .from("participants")
      .upsert(
        { anonymous_session_id: deviceId, display_name: playerLabel() },
        { onConflict: "anonymous_session_id", ignoreDuplicates: true },
      );
    if (error) throw new Error(`participant insert: ${error.message}`);
    row = await find();
    if (!row) throw new Error("participant missing after insert");
  }
  return { id: row.id, label: row.display_name ?? "Fan" };
}

/** One session per device per campaign; the team alternates in join order. Same pattern as above. */
async function ensureSession(campaignId: string, participantId: string): Promise<SessionRow> {
  const db = getSupabaseAdmin();
  const find = async () => {
    const { data, error } = await db
      .from("game_sessions")
      .select(SESSION_COLUMNS)
      .eq("campaign_id", campaignId)
      .eq("participant_id", participantId)
      .maybeSingle();
    if (error) throw new Error(`session: ${error.message}`);
    return data as SessionRow | null;
  };

  let session = await find();
  if (!session) {
    const { count, error: countError } = await db
      .from("game_sessions")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", campaignId);
    if (countError) throw new Error(`session count: ${countError.message}`);
    const team: Team = (count ?? 0) % 2 === 0 ? "left" : "right";

    const { error } = await db.from("game_sessions").upsert(
      {
        campaign_id: campaignId,
        participant_id: participantId,
        team,
        // Same clock as completed_at (set by submit), so the duration tie-break compares like with like.
        started_at: new Date().toISOString(),
      },
      { onConflict: "campaign_id,participant_id", ignoreDuplicates: true },
    );
    if (error) throw new Error(`session insert: ${error.message}`);
    session = await find();
    if (!session) throw new Error("session missing after insert");
  }
  return session;
}

async function loadPublicQuestions(campaignId: string): Promise<PublicQuestion[]> {
  // correct_option_index is never selected here.
  const { data, error } = await getSupabaseAdmin()
    .from("game_questions")
    .select("id,position,prompt,options,points")
    .eq("campaign_id", campaignId)
    .order("position");
  if (error) throw new Error(`questions: ${error.message}`);
  return (data ?? []).map((q) => ({
    id: q.id,
    position: q.position,
    prompt: q.prompt,
    options: q.options as string[],
    points: q.points,
  }));
}

/** POST /api/campaigns/:campaignId/join (idempotent). */
export async function POST(request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);
  const body = await readJson(request, JoinSchema);
  if (!body.ok) return body.response;

  try {
    const campaign = await loadCampaign(campaignId);
    if (!campaign) return fail("NOT_FOUND", "Campaign not found", 404);
    if (campaign.status !== "active") {
      return fail("CAMPAIGN_NOT_ACTIVE", "This campaign is not active", 409);
    }

    const deviceId = body.data.anonymousSessionId;
    const [participant, questions] = await Promise.all([
      ensureParticipant(deviceId),
      loadPublicQuestions(campaignId),
    ]);
    const session = await ensureSession(campaignId, participant.id);
    const result =
      session.status === "completed" ? await buildSubmitResult(campaign, session, participant.label) : null;

    return ok<JoinCampaignResult>({
      anonymousSessionId: deviceId,
      participantId: participant.id,
      playerLabel: participant.label,
      sessionId: session.id,
      team: session.team ?? "left",
      questions,
      result,
    });
  } catch (err) {
    console.error("[join]", err);
    return fail("INTERNAL_ERROR", "Could not join the campaign", 500);
  }
}

import { fail, ok } from "@/lib/api-response";
import { idSchema, labelOf, loadRanking } from "@/lib/fan";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { LeaderboardResult, Team } from "@/lib/types";

const TEAMS: Team[] = ["left", "right"];

/** GET /api/campaigns/:campaignId/leaderboard: top 10, totals, teams. Never exposes ids. */
export async function GET(_request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);

  try {
    const [{ data: campaign, error }, { all, ranked }] = await Promise.all([
      getSupabaseAdmin().from("campaigns").select("id").eq("id", campaignId).maybeSingle(),
      loadRanking(campaignId),
    ]);
    if (error) throw new Error(error.message);
    if (!campaign) return fail("NOT_FOUND", "Campaign not found", 404);

    return ok<LeaderboardResult>({
      totalParticipants: all.length,
      entries: ranked.slice(0, 10).map((s, i) => ({ rank: i + 1, playerLabel: labelOf(s), score: s.score })),
      teams: TEAMS.map((team) => ({
        team,
        totalScore: ranked.filter((s) => s.team === team).reduce((sum, s) => sum + s.score, 0),
        players: all.filter((s) => s.team === team).length,
      })),
    });
  } catch (err) {
    console.error("[leaderboard]", err);
    return fail("INTERNAL_ERROR", "Could not load the leaderboard", 500);
  }
}

import { fail, ok } from "@/lib/api-response";
import { idSchema } from "@/lib/fan";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { CampaignStats } from "@/lib/types";

const PAGE = 1000;
const round = (n: number, decimals: number) => Math.round(n * 10 ** decimals) / 10 ** decimals;

/**
 * GET /api/campaigns/:campaignId/stats. Five separate funnel metrics, never merged.
 * A verified redemption proves a reward was claimed, not a purchase.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);

  try {
    const db = getSupabaseAdmin();
    const { data: campaign, error } = await db
      .from("campaigns")
      .select("name,reward_score_threshold,reward_stock,activation_price_eur")
      .eq("id", campaignId)
      .maybeSingle();
    if (error) throw new Error(`campaign: ${error.message}`);
    if (!campaign) return fail("NOT_FOUND", "Campaign not found", 404);

    /** Row count for this campaign; with minScore, only completed sessions scoring at least that. */
    const count = async (table: string, minScore?: number) => {
      let q = db.from(table).select("*", { count: "exact", head: true }).eq("campaign_id", campaignId);
      if (minScore !== undefined) q = q.eq("status", "completed").gte("score", minScore);
      const { count: n, error: countError } = await q;
      if (countError) throw new Error(`count ${table}: ${countError.message}`);
      return n ?? 0;
    };
    const completedScores = async () => {
      const scores: number[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error: scoreError } = await db
          .from("game_sessions")
          .select("score")
          .eq("campaign_id", campaignId)
          .eq("status", "completed")
          .order("id")
          .range(from, from + PAGE - 1);
        if (scoreError) throw new Error(`scores: ${scoreError.message}`);
        scores.push(...data.map((r) => r.score as number));
        if (data.length < PAGE) return scores;
      }
    };

    const [visits, participants, rewards, redemptions, qualified, scores] = await Promise.all([
      count("campaign_visits"),
      count("game_sessions"),
      count("rewards"), // every reward row: issued, redeemed or expired
      count("redemptions"),
      count("game_sessions", campaign.reward_score_threshold),
      completedScores(),
    ]);

    const price: number | null = campaign.activation_price_eur;
    const stats: CampaignStats = {
      campaignVisits: visits,
      uniqueParticipants: participants,
      completedActivities: scores.length,
      rewardsUnlocked: rewards,
      verifiedRedemptions: redemptions,
      averageScore: scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length, 1) : 0,
      redemptionRate: rewards ? round(redemptions / rewards, 4) : 0,
      // Each reward belongs to one qualified, completed session: the rest qualified after stock ran out.
      rewardsOutOfStock: Math.max(0, qualified - rewards),
      rewardStockRemaining: campaign.reward_stock,
      activationPriceEur: price,
      costPerVerifiedRedemptionEur: price && redemptions ? round(price / redemptions, 2) : null,
      isSimulation: campaign.name.startsWith("SIMULARE"),
    };
    return ok(stats);
  } catch (err) {
    console.error("[stats]", err);
    return fail("INTERNAL_ERROR", "Could not load the stats", 500);
  }
}

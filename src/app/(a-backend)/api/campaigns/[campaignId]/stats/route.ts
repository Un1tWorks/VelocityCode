import { fail, ok } from "@/lib/api-response";
import { idSchema } from "@/lib/fan";
import { loadCampaignStats } from "@/lib/stats";
import type { CampaignStats } from "@/lib/types";

/**
 * GET /api/campaigns/:campaignId/stats. Five separate funnel metrics, never merged.
 * The same numbers feed the AI report (src/lib/stats.ts).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);

  try {
    const loaded = await loadCampaignStats(campaignId);
    if (!loaded) return fail("NOT_FOUND", "Campaign not found", 404);
    return ok<CampaignStats>(loaded.stats);
  } catch (err) {
    console.error("[stats]", err);
    return fail("INTERNAL_ERROR", "Could not load the stats", 500);
  }
}

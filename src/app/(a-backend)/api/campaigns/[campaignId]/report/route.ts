import { fail, ok } from "@/lib/api-response";
import { idSchema } from "@/lib/fan";
import { fallbackReport, generateSponsorReport } from "@/lib/sponsor-report";
import { loadCampaignStats } from "@/lib/stats";
import type { SponsorReport } from "@/lib/types";

/** The AI has 10 s; the function itself may run longer than Vercel's default without being killed. */
export const maxDuration = 30;

/**
 * POST /api/campaigns/:campaignId/report: the sponsor report, written from the GET stats
 * numbers only. HTTP 200 with source "ai", or "fallback" (a template from the same numbers).
 */
export async function POST(_request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);

  let loaded;
  try {
    loaded = await loadCampaignStats(campaignId);
  } catch (err) {
    console.error("[report] stats", err);
    return fail("INTERNAL_ERROR", "Could not load the stats", 500);
  }
  if (!loaded) return fail("NOT_FOUND", "Campaign not found", 404);

  try {
    return ok<SponsorReport>(await generateSponsorReport(loaded));
  } catch (err) {
    console.error("[report]", err);
    return ok<SponsorReport>({ source: "fallback", ...fallbackReport(loaded) });
  }
}

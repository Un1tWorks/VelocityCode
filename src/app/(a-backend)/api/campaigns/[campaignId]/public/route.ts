import { fail, ok } from "@/lib/api-response";
import { idSchema, loadCampaign } from "@/lib/fan";
import type { PublicCampaign } from "@/lib/types";

/** GET /api/campaigns/:campaignId/public. Never records a visit, never returns answers. */
export async function GET(_request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);

  try {
    const c = await loadCampaign(campaignId);
    if (!c) return fail("NOT_FOUND", "Campaign not found", 404);

    const campaign: PublicCampaign = {
      id: c.id,
      name: c.name,
      description: c.description,
      instructions: c.instructions,
      status: c.status,
      sponsorName: c.sponsors?.name ?? "",
      sponsorLogoUrl: c.sponsors?.logo_url ?? null,
      rewardTitle: c.reward_title,
      rewardsLeft: c.reward_stock,
    };
    return ok({ campaign });
  } catch (err) {
    console.error("[public]", err);
    return fail("INTERNAL_ERROR", "Could not load the campaign", 500);
  }
}

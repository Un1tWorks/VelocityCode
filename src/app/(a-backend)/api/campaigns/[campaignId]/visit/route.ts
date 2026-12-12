import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api-response";
import { deviceIdSchema, idSchema } from "@/lib/fan";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { RecordVisitResult } from "@/lib/types";

const VisitSchema = z.object({ anonymousSessionId: deviceIdSchema });

/**
 * POST /api/campaigns/:campaignId/visit: one visit per device per campaign.
 * Only active campaigns count, so opening a draft or the SIMULARE campaign changes no numbers.
 */
export async function POST(request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);
  const body = await readJson(request, VisitSchema);
  if (!body.ok) return body.response;

  try {
    const db = getSupabaseAdmin();
    const { data: campaign, error: campaignError } = await db
      .from("campaigns")
      .select("status")
      .eq("id", campaignId)
      .maybeSingle();
    if (campaignError) throw new Error(campaignError.message);
    if (!campaign) return fail("NOT_FOUND", "Campaign not found", 404);
    if (campaign.status !== "active") return ok<RecordVisitResult>({ recorded: false });

    // The unique index (campaign_id, anonymous_session_id) is partial, so PostgREST
    // cannot target it with ON CONFLICT: insert and treat a unique violation as "already counted".
    const { error } = await db
      .from("campaign_visits")
      .insert({ campaign_id: campaignId, anonymous_session_id: body.data.anonymousSessionId });
    if (error?.code === "23505") return ok<RecordVisitResult>({ recorded: false });
    if (error) throw new Error(error.message);
    return ok<RecordVisitResult>({ recorded: true });
  } catch (err) {
    console.error("[visit]", err);
    return fail("INTERNAL_ERROR", "Could not record the visit", 500);
  }
}

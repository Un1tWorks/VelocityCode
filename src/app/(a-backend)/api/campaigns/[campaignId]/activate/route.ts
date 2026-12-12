import { fail, ok } from "@/lib/api-response";
import { appUrl } from "@/lib/app-url";
import { idSchema } from "@/lib/fan";
import { getSupabaseAdmin } from "@/lib/supabase-server";

/**
 * POST /api/campaigns/:campaignId/activate: draft -> active, in one conditional update.
 * Already active returns the same 200 (a double click is harmless); paused/completed is refused.
 */
export async function POST(request: Request, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!idSchema.safeParse(campaignId).success) return fail("NOT_FOUND", "Campaign not found", 404);
  const result = { campaignId, status: "active" as const, joinUrl: `${appUrl(request)}/c/${campaignId}` };

  try {
    const db = getSupabaseAdmin();
    const { data: updated, error } = await db
      .from("campaigns")
      .update({ status: "active", updated_at: new Date().toISOString() })
      .eq("id", campaignId)
      .eq("status", "draft")
      .select("id");
    if (error) throw new Error(`activate: ${error.message}`);
    if (updated.length > 0) return ok(result);

    const { data: current, error: readError } = await db
      .from("campaigns")
      .select("status")
      .eq("id", campaignId)
      .maybeSingle();
    if (readError) throw new Error(`read: ${readError.message}`);
    if (!current) return fail("NOT_FOUND", "Campaign not found", 404);
    if (current.status === "active") return ok(result);
    return fail("VALIDATION_ERROR", "Only a draft campaign can be activated", 409);
  } catch (err) {
    console.error("[activate]", err);
    return fail("INTERNAL_ERROR", "Could not activate the campaign", 500);
  }
}

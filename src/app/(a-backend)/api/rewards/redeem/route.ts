import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api-response";
import { sha256hex } from "@/lib/reward-token";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { RedemptionResult, RedemptionStatus } from "@/lib/types";

const RedeemSchema = z.object({
  token: z.string().trim().min(1).max(200),
  pin: z.string().max(200),
});

const MESSAGES: Record<RedemptionStatus, string> = {
  redeemed: "Premiu validat. Poti inmana premiul.",
  already_redeemed: "Codul a fost deja folosit.",
  expired: "Codul a expirat.",
  invalid: "Cod invalid.",
};

/** Constant-time PIN check: both sides hashed to 32 bytes, so the buffers always have equal length. */
function pinMatches(pin: string): boolean {
  const expected = process.env.BOOTH_PIN ?? "";
  if (expected.length < 6) throw new Error("BOOTH_PIN is missing or shorter than 6 characters");
  const a = createHash("sha256").update(pin, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

/**
 * POST /api/rewards/redeem. The one-time check is the atomic SQL redeem_reward().
 * All four outcomes are HTTP 200; only a wrong PIN or a bad body is an error.
 */
export async function POST(request: Request) {
  const body = await readJson(request, RedeemSchema);
  if (!body.ok) return body.response;

  try {
    if (!pinMatches(body.data.pin)) return fail("INVALID_PIN", "PIN gresit", 401);

    const db = getSupabaseAdmin();
    const { data, error } = await db.rpc("redeem_reward", {
      p_token_hash: sha256hex(body.data.token),
      p_redeemed_by: "booth",
    });
    if (error) throw new Error(`redeem_reward: ${error.message}`);
    const row = (data as { result: string; reward_id: string | null }[] | null)?.[0];
    const status: RedemptionStatus =
      row?.result === "redeemed" || row?.result === "already_redeemed" || row?.result === "expired"
        ? row.result
        : "invalid";

    let rewardTitle: string | null = null;
    let ageRestricted: boolean | null = null;
    if (status !== "invalid" && row?.reward_id) {
      // rewards.campaign_id has no direct FK to campaigns, so two small reads instead of an embed.
      const { data: reward, error: rewardError } = await db
        .from("rewards")
        .select("campaign_id")
        .eq("id", row.reward_id)
        .single();
      if (rewardError) throw new Error(`reward: ${rewardError.message}`);
      const { data: campaign, error: campaignError } = await db
        .from("campaigns")
        .select("reward_title,reward_age_restricted")
        .eq("id", reward.campaign_id)
        .single();
      if (campaignError) throw new Error(`campaign: ${campaignError.message}`);
      rewardTitle = campaign.reward_title;
      ageRestricted = campaign.reward_age_restricted;
    }

    return ok<RedemptionResult>({ status, message: MESSAGES[status], rewardTitle, ageRestricted });
  } catch (err) {
    console.error("[redeem]", err);
    return fail("INTERNAL_ERROR", "Could not check the reward", 500);
  }
}

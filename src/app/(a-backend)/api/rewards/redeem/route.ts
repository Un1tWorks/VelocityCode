import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api-response";
import { checkBoothPin } from "@/lib/booth-pin";
import { sha256hex } from "@/lib/reward-token";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { RedemptionResult, RedemptionStatus } from "@/lib/types";

// The PIN is read and checked first; the token is looked at only after a right PIN,
// so a wrong PIN gets 401 whatever the token is (missing, empty or unknown).
const BodySchema = z.object({ pin: z.string().max(200), token: z.unknown().optional() });
const TokenSchema = z.string().trim().min(1).max(200);

const MESSAGES: Record<RedemptionStatus, string> = {
  redeemed: "Premiu validat. Poti inmana premiul.",
  already_redeemed: "Codul a fost deja folosit.",
  expired: "Codul a expirat.",
  invalid: "Cod invalid.",
};

const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));

/**
 * POST /api/rewards/redeem. Order: PIN (with the wrong-attempt limit), then the token.
 * The one-time check is the atomic SQL redeem_reward().
 * All four outcomes are HTTP 200; only a wrong PIN, a locked client or a bad body is an error.
 */
export async function POST(request: Request) {
  const body = await readJson(request, BodySchema);
  if (!body.ok) return body.response;

  try {
    const pin = await checkBoothPin(request, body.data.pin);
    if (pin.outcome === "locked") {
      return fail(
        "TOO_MANY_PIN_ATTEMPTS",
        `Prea multe PIN-uri gresite. Incearca din nou peste ${minutes(pin.retryAfterSeconds)} min.`,
        429,
        { retryAfterSeconds: pin.retryAfterSeconds },
      );
    }
    if (pin.outcome === "wrong") {
      const left = pin.attemptsLeft === 1 ? "o incercare" : `${pin.attemptsLeft} incercari`;
      return fail("INVALID_PIN", `PIN gresit. Mai ai ${left}.`, 401);
    }

    const token = TokenSchema.safeParse(body.data.token);
    if (!token.success) return fail("VALIDATION_ERROR", "token: lipseste sau e prea lung", 400);

    const db = getSupabaseAdmin();
    const { data, error } = await db.rpc("redeem_reward", {
      p_token_hash: sha256hex(token.data),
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
    let sponsorName: string | null = null;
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
        .select("reward_title,reward_age_restricted,sponsors(name)")
        .eq("id", reward.campaign_id)
        .single();
      if (campaignError) throw new Error(`campaign: ${campaignError.message}`);
      rewardTitle = campaign.reward_title;
      ageRestricted = campaign.reward_age_restricted;
      // Same embed read as src/lib/stats.ts: supabase-js types it loosely.
      const sponsor = campaign.sponsors as unknown as { name: string } | { name: string }[] | null;
      sponsorName = (Array.isArray(sponsor) ? sponsor[0]?.name : sponsor?.name) ?? null;
    }

    return ok<RedemptionResult>({ status, message: MESSAGES[status], rewardTitle, ageRestricted, sponsorName });
  } catch (err) {
    console.error("[redeem]", err);
    return fail("INTERNAL_ERROR", "Could not check the reward", 500);
  }
}

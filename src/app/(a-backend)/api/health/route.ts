import { hasAiKey } from "@/lib/ai";
import { fail, ok } from "@/lib/api-response";
import { hasRewardTokenSecret } from "@/lib/reward-token";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { HealthResult } from "@/lib/types";

/**
 * GET /api/health: ops check for A (deploy, demo morning). Not used by any screen.
 * Proves the migration is applied and the service-role key works: a row count per
 * table, and a redeem_reward call with a hash no token can produce (no writes).
 * Reports env vars as booleans only, never their values.
 */
const TABLES = [
  "events",
  "sponsors",
  "campaigns",
  "campaign_visits",
  "participants",
  "game_sessions",
  "game_questions",
  "rewards",
  "redemptions",
] as const;

/** 64 zeros: not the sha256 of any real token, so redeem_reward finds nothing and writes nothing. */
const PROBE_HASH = "0".repeat(64);

export async function GET() {
  const env = {
    supabase: !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    rewardTokenSecret: hasRewardTokenSecret(),
    boothPin: (process.env.BOOTH_PIN ?? "").length >= 6,
    aiKey: hasAiKey(),
  };

  if (!env.supabase) {
    return fail("INTERNAL_ERROR", "Database is not configured", 500);
  }

  try {
    const supabase = getSupabaseAdmin();

    const counts = await Promise.all(
      TABLES.map(async (table) => {
        const { count, error } = await supabase
          .from(table)
          .select("*", { count: "exact", head: true });
        if (error) console.error(`[health] ${table}:`, error.message);
        return [table, error ? null : (count ?? 0)] as const;
      }),
    );
    const tables = Object.fromEntries(counts) as Record<(typeof TABLES)[number], number | null>;

    const { data: probe, error: probeError } = await supabase.rpc("redeem_reward", {
      p_token_hash: PROBE_HASH,
      p_redeemed_by: "health",
    });
    if (probeError) console.error("[health] redeem_reward:", probeError.message);
    const redeemRewardProbe: string | null =
      !probeError && Array.isArray(probe) && probe.length > 0 ? String(probe[0].result) : null;

    const healthy = counts.every(([, n]) => n !== null) && redeemRewardProbe === "invalid";
    return ok<HealthResult>({ database: healthy ? "ok" : "error", tables, redeemRewardProbe, env }, healthy ? 200 : 503);
  } catch (err) {
    console.error("[health]", err);
    return fail("INTERNAL_ERROR", "Database check failed", 500);
  }
}

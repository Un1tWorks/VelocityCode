import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase-server";

/**
 * Booth PIN check with a wrong-attempt limit (docs/API_CONTRACT.md, section 8).
 * Per client (the request IP, stored only as an HMAC): PIN_MAX_FAILURES wrong PINs
 * within PIN_WINDOW_SECONDS lock that client for PIN_LOCK_SECONDS. While locked,
 * even the right PIN is refused, so the lock cannot be used to test guesses.
 * A right PIN clears the client's count.
 *
 * State lives in the booth_pin_failures table through the atomic SQL function
 * booth_pin_attempt(), so every Vercel instance sees the same count. If that
 * function is missing or the call fails, an in-memory copy of the same rules
 * takes over (per server instance only) and the redeem flow keeps working.
 */
// 10, not 5: every booth phone on the demo hotspot shares one IP, so one count.
export const PIN_MAX_FAILURES = 10;
export const PIN_WINDOW_SECONDS = 15 * 60;
export const PIN_LOCK_SECONDS = 5 * 60;

export type PinOutcome =
  | { outcome: "ok" }
  | { outcome: "wrong"; attemptsLeft: number }
  | { outcome: "locked"; retryAfterSeconds: number };

function boothPin(): string {
  const expected = process.env.BOOTH_PIN ?? "";
  if (expected.length < 6) throw new Error("BOOTH_PIN is missing or shorter than 6 characters");
  return expected;
}

/** Constant-time PIN check: both sides hashed to 32 bytes, so the buffers always have equal length. */
function pinMatches(pin: string, expected: string): boolean {
  const a = createHash("sha256").update(pin, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

/**
 * One key per client. On Vercel the first x-forwarded-for entry is the client IP set by
 * the platform (not spoofable there; under a plain `next start` it is). Stored as an HMAC,
 * so the table never holds an address. Keyed with REWARD_TOKEN_SECRET, not the PIN, so a
 * reader of the table cannot test PIN guesses offline against a known IP.
 */
function clientKey(request: Request, pin: string): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  const secret = process.env.REWARD_TOKEN_SECRET || pin;
  return createHmac("sha256", secret).update(`booth-pin:${ip}`).digest("hex").slice(0, 32);
}

export interface MemoryState {
  failures: number;
  windowStartedAt: number;
  lockedUntil: number | null;
}

const memory = new Map<string, MemoryState>();

/** Same rules as booth_pin_attempt() in supabase/migrations/0001_init.sql. Exported for the offline check. */
export function memoryAttempt(
  store: Map<string, MemoryState>,
  key: string,
  pinOk: boolean,
  now: number,
): PinOutcome {
  const row = store.get(key);
  if (row?.lockedUntil && row.lockedUntil > now) {
    return { outcome: "locked", retryAfterSeconds: Math.ceil((row.lockedUntil - now) / 1000) };
  }
  if (pinOk) {
    store.delete(key);
    return { outcome: "ok" };
  }
  const fresh = !row || row.windowStartedAt <= now - PIN_WINDOW_SECONDS * 1000;
  const failures = fresh ? 1 : row.failures + 1;
  if (failures >= PIN_MAX_FAILURES) {
    store.set(key, { failures: 0, windowStartedAt: now, lockedUntil: now + PIN_LOCK_SECONDS * 1000 });
    return { outcome: "locked", retryAfterSeconds: PIN_LOCK_SECONDS };
  }
  store.set(key, { failures, windowStartedAt: fresh ? now : row.windowStartedAt, lockedUntil: null });
  return { outcome: "wrong", attemptsLeft: PIN_MAX_FAILURES - failures };
}

let warnedFallback = false;

async function dbAttempt(key: string, pinOk: boolean): Promise<PinOutcome> {
  const { data, error } = await getSupabaseAdmin().rpc("booth_pin_attempt", {
    p_client_key: key,
    p_pin_ok: pinOk,
    p_max_failures: PIN_MAX_FAILURES,
    p_window_seconds: PIN_WINDOW_SECONDS,
    p_lock_seconds: PIN_LOCK_SECONDS,
  });
  if (error) throw new Error(error.message);
  const row = (data as { outcome: string; attempts_left: number; retry_after_seconds: number }[] | null)?.[0];
  if (row?.outcome === "ok") return { outcome: "ok" };
  if (row?.outcome === "wrong") return { outcome: "wrong", attemptsLeft: row.attempts_left };
  if (row?.outcome === "locked") return { outcome: "locked", retryAfterSeconds: Math.max(1, row.retry_after_seconds) };
  throw new Error(`unexpected answer: ${JSON.stringify(data)}`);
}

/** Checks the PIN before anything else in the redeem route, whatever the token is. */
export async function checkBoothPin(request: Request, pin: string): Promise<PinOutcome> {
  const expected = boothPin();
  const pinOk = pinMatches(pin, expected);
  const key = clientKey(request, expected);
  try {
    return await dbAttempt(key, pinOk);
  } catch (err) {
    if (!warnedFallback) {
      warnedFallback = true;
      console.warn("[booth-pin] booth_pin_attempt failed, using the in-memory limit:", (err as Error).message);
    }
    return memoryAttempt(memory, key, pinOk, Date.now());
  }
}

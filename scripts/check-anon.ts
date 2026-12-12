/**
 * A9 security check: `npm run check:anon`.
 *
 * With the Supabase ANON (publishable) key, the Data API must refuse everything: the two
 * requests from root CLAUDE.md section 9 (rpc/redeem_reward, game_questions) plus the other
 * tables, rpc/issue_reward and an insert into campaign_visits. Every request must get HTTP >= 400.
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_ANON_KEY from the environment or .env.local.
 * The anon key is used ONLY by this script (the app never uses it) and is never printed.
 * Exit code 0 = every request refused, 1 = something answered, 2 = missing configuration.
 */
try {
  process.loadEnvFile(".env.local");
} catch {
  // no .env.local: use the environment as is
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
const anon = process.env.SUPABASE_ANON_KEY?.trim();
if (!url || !anon) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_ANON_KEY (put the anon key in .env.local; never commit it).");
  process.exit(2);
}

// A legacy anon key is a JWT and goes in both headers (as supabase-js sends it);
// a new publishable key (sb_publishable_...) goes only in the apikey header.
const isJwt = anon.startsWith("eyJ");
const headers: Record<string, string> = {
  apikey: anon,
  "Content-Type": "application/json",
  ...(isJwt ? { Authorization: `Bearer ${anon}` } : {}),
};

const DEMO_CAMPAIGN = "5eed0000-0000-4000-8000-000000000010";
const ZERO_UUID = "00000000-0000-4000-8000-000000000000";

interface Check {
  label: string;
  method: "GET" | "POST";
  path: string;
  body?: unknown;
  /** One of the two requests named in root CLAUDE.md section 9. */
  required?: boolean;
}

const checks: Check[] = [
  {
    label: "rpc redeem_reward",
    method: "POST",
    path: "/rest/v1/rpc/redeem_reward",
    body: { p_token_hash: "0".repeat(64), p_redeemed_by: "anon-check" },
    required: true,
  },
  { label: "select game_questions", method: "GET", path: "/rest/v1/game_questions?select=*&limit=1", required: true },
  {
    label: "rpc issue_reward",
    method: "POST",
    path: "/rest/v1/rpc/issue_reward",
    body: {
      p_reward_id: ZERO_UUID,
      p_game_session_id: ZERO_UUID,
      p_campaign_id: ZERO_UUID,
      p_participant_id: ZERO_UUID,
      p_token_hash: "0".repeat(64),
    },
  },
  ...["events", "sponsors", "campaigns", "campaign_visits", "participants", "game_sessions", "rewards", "redemptions"].map(
    (table): Check => ({ label: `select ${table}`, method: "GET", path: `/rest/v1/${table}?select=*&limit=1` }),
  ),
  {
    label: "insert campaign_visits",
    method: "POST",
    path: "/rest/v1/campaign_visits",
    body: { campaign_id: DEMO_CAMPAIGN, anonymous_session_id: `anon-check-${Date.now()}` },
  },
];

async function main() {
  console.log(`Supabase Data API with the anon key (${isJwt ? "legacy JWT" : "publishable"} key, value not shown)\n`);
  let answered = 0;
  for (const c of checks) {
    const res = await fetch(`${url}${c.path}`, {
      method: c.method,
      headers: c.method === "POST" && !c.path.includes("/rpc/") ? { ...headers, Prefer: "return=minimal" } : headers,
      body: c.body === undefined ? undefined : JSON.stringify(c.body),
    });
    const text = await res.text();
    let detail: string;
    if (res.ok) {
      answered++;
      let rows = "";
      try {
        const parsed: unknown = JSON.parse(text);
        rows = Array.isArray(parsed) ? `, ${parsed.length} row(s)` : "";
      } catch {
        // empty body (return=minimal)
      }
      detail = `ANSWERED${rows}`;
    } else {
      let msg = text.slice(0, 120);
      try {
        const e = JSON.parse(text) as { code?: string; message?: string };
        msg = [e.code, e.message].filter(Boolean).join(" ").slice(0, 120);
      } catch {
        // not JSON
      }
      detail = `refused: ${msg}`;
    }
    console.log(`${res.ok ? "FAIL" : "PASS"}  ${c.required ? "[sec 9] " : ""}${c.method} ${c.label}: HTTP ${res.status} ${detail}`);
  }
  await removeTestVisit();
  console.log(answered ? `\n${answered} request(s) were NOT refused` : "\nALL REFUSED");
  process.exit(answered ? 1 : 0);
}

/** If the anon insert got through (a finding), remove that one row with the service role. */
async function removeTestVisit() {
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!service) return;
  const res = await fetch(`${url}/rest/v1/campaign_visits?anonymous_session_id=like.anon-check-*`, {
    method: "DELETE",
    headers: {
      apikey: service,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(service.startsWith("eyJ") ? { Authorization: `Bearer ${service}` } : {}),
    },
  });
  if (!res.ok) return;
  const removed = (await res.json()) as unknown[];
  if (removed.length) console.log(`(removed ${removed.length} test visit row(s) the anon insert created)`);
}

main().catch((err) => {
  console.error("check-anon crashed:", err instanceof Error ? err.message : err);
  process.exit(2);
});

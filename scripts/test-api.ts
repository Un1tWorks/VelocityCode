/**
 * npm run test:api [baseUrl]   (default http://localhost:3000)
 * The four tests from CLAUDE.md section 12, through the HTTP API only, on a campaign this
 * script creates (stock 1). Needs BOOTH_PIN; with the Supabase keys it deletes its own rows
 * at the end (production shares the database).
 */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const BASE = (process.argv[2] || process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const PIN = process.env.BOOTH_PIN ?? "";

let failures = 0;
function check(name: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!cond) failures++;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
  const res = await fetch(BASE + path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

const ANSWERS = [1, 2, 0, 2, 0];
const questions = ANSWERS.map((correct, i) => ({
  position: i + 1,
  prompt: `Test question ${i + 1}?`,
  options: ["A", "B", "C", "D"],
  correctOptionIndex: correct,
  points: 10,
}));

async function main() {
  console.log(`Testing ${BASE}\n`);
  const run = Date.now();
  const deviceX = `test-api-x-${run}`;
  const deviceY = `test-api-y-${run}`;
  let campaignId: string | null = null;

  try {
    // Setup through the organizer API: a campaign with stock 1.
    const options = await call("GET", "/api/organizer/options");
    check("organizer options", options.status === 200 && options.json.data.events.length > 0 && options.json.data.sponsors.length > 0);
    const created = await call("POST", "/api/campaigns", {
      eventId: options.json.data.events[0].id,
      sponsorId: options.json.data.sponsors[0].id,
      campaign: {
        name: `TEST api ${run}`,
        description: "Automated test",
        objective: "Test",
        instructions: "Test",
        rewardTitle: "Test reward",
        rewardScoreThreshold: 30,
        rewardStock: 1,
        rewardAgeRestricted: true,
        activationPriceEur: 100,
        questions,
      },
    });
    campaignId = created.json.data?.campaignId ?? null;
    check("create campaign -> 201 draft", created.status === 201 && created.json.data.status === "draft", created.json.data?.joinUrl);
    const draftJoin = await call("POST", `/api/campaigns/${campaignId}/join`, { anonymousSessionId: deviceX });
    check("join a draft -> 409 CAMPAIGN_NOT_ACTIVE", draftJoin.status === 409);
    const act1 = await call("POST", `/api/campaigns/${campaignId}/activate`);
    const act2 = await call("POST", `/api/campaigns/${campaignId}/activate`);
    check("activate, twice -> 200 active", act1.status === 200 && act2.status === 200 && act2.json.data.status === "active");

    // TEST 1: join twice with the same device id -> same participant and session.
    await call("POST", `/api/campaigns/${campaignId}/visit`, { anonymousSessionId: deviceX });
    const j1 = await call("POST", `/api/campaigns/${campaignId}/join`, { anonymousSessionId: deviceX });
    const j2 = await call("POST", `/api/campaigns/${campaignId}/join`, { anonymousSessionId: deviceX });
    check("TEST join twice -> same participant and session",
      j1.status === 200 && j1.json.data.participantId === j2.json.data.participantId && j1.json.data.sessionId === j2.json.data.sessionId);

    // TEST 2: submit twice -> same score and same token.
    const right = j1.json.data.questions.map((q: { id: string; position: number }) => ({
      questionId: q.id,
      selectedOptionIndex: ANSWERS[q.position - 1],
    }));
    const negative = await call("POST", `/api/sessions/${j1.json.data.sessionId}/submit`, {
      answers: [{ questionId: right[0].questionId, selectedOptionIndex: -1 }],
    });
    const unknownId = await call("POST", `/api/sessions/${j1.json.data.sessionId}/submit`, {
      answers: [{ questionId: "not-a-question", selectedOptionIndex: 0 }],
    });
    check("negative index / unknown question -> 400 INVALID_ANSWERS",
      negative.json.error?.code === "INVALID_ANSWERS" && unknownId.json.error?.code === "INVALID_ANSWERS");
    const s1 = await call("POST", `/api/sessions/${j1.json.data.sessionId}/submit`, { answers: right });
    const s2 = await call("POST", `/api/sessions/${j1.json.data.sessionId}/submit`, { answers: right });
    const token: string | undefined = s1.json.data?.reward?.token;
    check("TEST submit twice -> same score and token",
      s1.status === 200 && s2.status === 200 && s1.json.data.rewardStatus === "issued" && !!token &&
        s1.json.data.score === s2.json.data.score && s2.json.data.reward?.token === token,
      `score ${s1.json.data?.score}`);

    // TEST 3: stock 1, two winners -> the second gets out_of_stock.
    const jY = await call("POST", `/api/campaigns/${campaignId}/join`, { anonymousSessionId: deviceY });
    const sY = await call("POST", `/api/sessions/${jY.json.data.sessionId}/submit`, { answers: right });
    check("TEST stock 1, second winner -> out_of_stock",
      sY.status === 200 && sY.json.data.score === 50 && sY.json.data.rewardStatus === "out_of_stock" && sY.json.data.reward === null);

    // TEST 4: redeem twice -> redeemed, then already_redeemed.
    const wrongPin = await call("POST", "/api/rewards/redeem", { token, pin: `${PIN}x` });
    // PIN first: a wrong PIN is refused before the token is looked at, even with no token.
    const wrongNoToken = await call("POST", "/api/rewards/redeem", { pin: `${PIN}x` });
    check("wrong PIN, no token -> 401 INVALID_PIN", wrongNoToken.status === 401 && wrongNoToken.json.error.code === "INVALID_PIN");
    check("wrong PIN -> 401 INVALID_PIN", wrongPin.status === 401 && wrongPin.json.error.code === "INVALID_PIN");
    const r1 = await call("POST", "/api/rewards/redeem", { token, pin: PIN });
    const r2 = await call("POST", "/api/rewards/redeem", { token, pin: PIN });
    check("TEST redeem twice -> redeemed, then already_redeemed",
      r1.status === 200 && r1.json.data.status === "redeemed" && r2.status === 200 && r2.json.data.status === "already_redeemed");
    check("redeem returns rewardTitle + ageRestricted", r1.json.data.rewardTitle === "Test reward" && r1.json.data.ageRestricted === true);
    const sponsorName = options.json.data.sponsors[0].name;
    check("redeem returns the reward's sponsorName", r1.json.data.sponsorName === sponsorName && r2.json.data.sponsorName === sponsorName,
      `${r1.json.data.sponsorName} vs ${sponsorName}`);
    const bad = await call("POST", "/api/rewards/redeem", { token: "not-a-real-token", pin: PIN });
    check("unknown token -> 200 invalid, nulls", bad.status === 200 && bad.json.data.status === "invalid" && bad.json.data.rewardTitle === null && bad.json.data.sponsorName === null);

    // Stats: five separate metrics.
    const st = (await call("GET", `/api/campaigns/${campaignId}/stats`)).json.data;
    check("stats", st.campaignVisits === 1 && st.uniqueParticipants === 2 && st.completedActivities === 2 &&
      st.rewardsUnlocked === 1 && st.verifiedRedemptions === 1 && st.rewardsOutOfStock === 1 &&
      st.rewardStockRemaining === 0 && st.redemptionRate === 1 && st.costPerVerifiedRedemptionEur === 100 &&
      st.averageScore === 50 && st.isSimulation === false, JSON.stringify(st));
  } finally {
    await cleanup(campaignId, [deviceX, deviceY]);
  }

  console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
  process.exit(failures ? 1 : 0);
}

/** Deletes the test campaign (cascades to its sessions, rewards, redemptions) and the test devices. */
async function cleanup(campaignId: string | null, devices: string[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log(`\n(no Supabase keys: test campaign ${campaignId} left in the database)`);
    return;
  }
  const db = createClient(url, key, { auth: { persistSession: false } });
  if (campaignId) await db.from("campaigns").delete().eq("id", campaignId);
  await db.from("participants").delete().in("anonymous_session_id", devices);
  console.log("\n(test rows deleted)");
}

main().catch((err) => {
  console.error("test crashed:", err instanceof Error ? err.message : err);
  process.exit(1);
});

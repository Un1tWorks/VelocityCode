/**
 * npm run seed: WIPES every STAGEPLAY table, then creates
 *   1. the demo campaign (active, stock 3), played live by the judges;
 *   2. a "SIMULARE - ..." campaign with festival-scale history for analytics.
 * Fixed ids: links and QR codes stay valid after a re-seed during the demo.
 * SIMULARE numbers are deterministic and match PITCH.md (3.100 scans, ~1.000 proven visits, 2.500 EUR).
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { FALLBACK_CAMPAIGN, FALLBACK_IS_PLACEHOLDER } from "../src/lib/fallback-campaign";
import { playerLabel } from "../src/lib/player-label";
import { rewardToken, sha256hex } from "../src/lib/reward-token";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const IDS = {
  demoEvent: "5eed0000-0000-4000-8000-000000000001",
  simEvent: "5eed0000-0000-4000-8000-000000000002",
  sponsor: "5eed0000-0000-4000-8000-000000000003",
  demoCampaign: "5eed0000-0000-4000-8000-000000000010",
  simCampaign: "5eed0000-0000-4000-8000-000000000020",
} as const;

/** Names Luci / the pitch team can change. */
const DEMO_EVENT_NAME = "HACKSTAGE 2026";
const SIM_EVENT_NAME = "Zi de festival, 155.000 de oameni (simulare)";
const SPONSOR_NAME = "Sponsor Demo";
const SIM_CAMPAIGN_NAME = "SIMULARE - zi de festival, 155.000 de oameni";
const ACTIVATION_PRICE_EUR = 2500;
const DEMO_REWARD_STOCK = 3;
const DEMO_REWARD_EXPIRES_AT = "2026-12-31T21:59:59Z"; // 23:59:59 Bucharest

/** SIMULARE funnel. Completed scores: qualified = stock + outOfStock. */
const SIM = {
  visits: 3100,
  participants: 2000,
  stock: 1300,
  outOfStock: 40,
  redemptions: 1000,
  qualifiedScores: { 50: 260, 40: 520, 30: 560 }, // 1340 = stock + outOfStock
  otherScores: { 20: 280, 10: 160, 0: 70 }, // 510 below the threshold
  start: Date.parse("2026-07-09T15:00:00Z"), // 18:00 Bucharest
} as const;
const HOUR = 3_600_000;

// Deterministic PRNG so the SIMULARE numbers and names are the same on every run.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261212);
const between = (min: number, max: number) => min + rand() * (max - min);
function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const iso = (ms: number) => new Date(ms).toISOString();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (.env.local)");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function insertAll(table: string, rows: object[], chunk = 1000) {
  for (let i = 0; i < rows.length; i += chunk) {
    const { error } = await db.from(table).insert(rows.slice(i, i + chunk));
    if (error) throw new Error(`insert ${table}: ${error.message}`);
  }
}

async function wipe() {
  const order = [
    "redemptions", "rewards", "game_questions", "game_sessions", "campaign_visits",
    "campaigns", "participants", "sponsors", "events",
  ];
  for (const table of order) {
    const { error } = await db.from(table).delete().not("id", "is", null);
    if (error) throw new Error(`wipe ${table}: ${error.message}`);
  }
}

function questionRows(campaignId: string) {
  return FALLBACK_CAMPAIGN.questions.map((q) => ({
    campaign_id: campaignId,
    position: q.position,
    prompt: q.prompt,
    options: q.options,
    correct_option_index: q.correctOptionIndex,
    points: q.points,
  }));
}

function campaignRow(id: string, eventId: string) {
  return {
    id,
    event_id: eventId,
    sponsor_id: IDS.sponsor,
    name: FALLBACK_CAMPAIGN.name,
    description: FALLBACK_CAMPAIGN.description,
    objective: "Aduce fanii la standul sponsorului",
    instructions: FALLBACK_CAMPAIGN.instructions,
    game_type: "quiz",
    reward_title: FALLBACK_CAMPAIGN.rewardTitle,
    reward_description: "Arata codul QR la standul sponsorului.",
    reward_score_threshold: FALLBACK_CAMPAIGN.rewardScoreThreshold,
    reward_age_restricted: false,
    activation_price_eur: ACTIVATION_PRICE_EUR,
  };
}

async function seedDemo() {
  await insertAll("campaigns", [{
    ...campaignRow(IDS.demoCampaign, IDS.demoEvent),
    status: "active",
    reward_stock: DEMO_REWARD_STOCK,
    reward_expires_at: DEMO_REWARD_EXPIRES_AT,
  }]);
  await insertAll("game_questions", questionRows(IDS.demoCampaign));
}

/**
 * Simulated history, inserted in bulk: the ONE allowed direct write of rewards and
 * redemptions (1.300 issue_reward calls for past events would be slow and pointless).
 * Tokens still follow the contract (sha256 of the HMAC of the reward id); the rewards
 * expired at the end of the simulated night, so a scan can only answer "expired".
 */
async function seedSimulation() {
  const campaignId = IDS.simCampaign;
  const threshold = FALLBACK_CAMPAIGN.rewardScoreThreshold;

  await insertAll("campaigns", [{
    ...campaignRow(campaignId, IDS.simEvent),
    name: SIM_CAMPAIGN_NAME,
    status: "completed",
    reward_stock: 0, // SIM.stock issued, then sold out
    reward_expires_at: iso(SIM.start + 10 * HOUR),
    starts_at: iso(SIM.start),
    ends_at: iso(SIM.start + 8 * HOUR),
  }]);
  await insertAll("game_questions", questionRows(campaignId));

  // Visits: one per device, over 7 hours of set breaks.
  const visitors = Array.from({ length: SIM.visits }, () => ({
    deviceId: `sim-${randomUUID()}`,
    visitedAt: SIM.start + rand() * 7 * HOUR,
  }));
  await insertAll("campaign_visits", visitors.map((v) => ({
    campaign_id: campaignId,
    anonymous_session_id: v.deviceId,
    visited_at: iso(v.visitedAt),
  })));

  // Participants: a subset of the visitors, each with one session.
  const players = shuffle([...visitors]).slice(0, SIM.participants).map((v) => {
    const createdAt = v.visitedAt + between(5_000, 60_000);
    return {
      participantId: randomUUID(),
      sessionId: randomUUID(),
      deviceId: v.deviceId,
      label: playerLabel(rand),
      createdAt,
      startedAt: createdAt + between(2_000, 20_000),
    };
  });
  await insertAll("participants", players.map((p) => ({
    id: p.participantId,
    anonymous_session_id: p.deviceId,
    display_name: p.label,
    created_at: iso(p.createdAt),
  })));

  // Exact score counts, shuffled over the players who finished.
  const scores = shuffle(
    Object.entries({ ...SIM.qualifiedScores, ...SIM.otherScores }).flatMap(([score, count]) =>
      Array<number>(count).fill(Number(score)),
    ),
  );
  // Teams alternate in join order, as in the join route.
  players.sort((a, b) => a.startedAt - b.startedAt);
  const sessions = players.map((p, i) => ({
    ...p,
    team: i % 2 === 0 ? "left" : "right",
    score: null as number | null,
    completedAt: null as number | null,
  }));
  // A random subset finishes (the rest stay in_progress), each with one of the exact scores.
  shuffle(sessions.map((_, i) => i)).slice(0, scores.length).forEach((idx, k) => {
    sessions[idx].score = scores[k];
    sessions[idx].completedAt = sessions[idx].startedAt + between(25_000, 120_000);
  });

  await insertAll("game_sessions", sessions.map((s) => ({
    id: s.sessionId,
    campaign_id: campaignId,
    participant_id: s.participantId,
    score: s.score ?? 0,
    status: s.completedAt === null ? "in_progress" : "completed",
    team: s.team,
    started_at: iso(s.startedAt),
    completed_at: s.completedAt === null ? null : iso(s.completedAt),
  })));

  // Rewards go to the first qualified finishers until the stock runs out.
  const qualified = sessions
    .filter((s) => s.completedAt !== null && (s.score ?? 0) >= threshold)
    .sort((a, b) => a.completedAt! - b.completedAt!);
  const winners = qualified.slice(0, SIM.stock).map((s) => ({
    rewardId: randomUUID(),
    session: s,
    redeemedAt: null as number | null,
  }));
  shuffle([...winners]).slice(0, SIM.redemptions).forEach((w) => {
    w.redeemedAt = w.session.completedAt! + between(3 * 60_000, 90 * 60_000);
  });

  await insertAll("rewards", winners.map((w) => ({
    id: w.rewardId,
    game_session_id: w.session.sessionId,
    campaign_id: campaignId,
    participant_id: w.session.participantId,
    token_hash: sha256hex(rewardToken(w.rewardId)),
    status: w.redeemedAt === null ? "issued" : "redeemed",
    expires_at: iso(SIM.start + 10 * HOUR),
    redeemed_at: w.redeemedAt === null ? null : iso(w.redeemedAt),
    created_at: iso(w.session.completedAt!),
  })));
  await insertAll("redemptions", winners.filter((w) => w.redeemedAt !== null).map((w) => ({
    reward_id: w.rewardId,
    campaign_id: campaignId,
    redeemed_at: iso(w.redeemedAt!),
    redeemed_by: "booth",
  })));
}

/** Reads the funnel back from the database, so the printout is a check, not an echo. */
async function funnel(campaignId: string) {
  const count = async (table: string, extra?: [string, string]) => {
    let q = db.from(table).select("*", { count: "exact", head: true }).eq("campaign_id", campaignId);
    if (extra) q = q.eq(extra[0], extra[1]);
    const { count: n, error } = await q;
    if (error) throw new Error(`count ${table}: ${error.message}`);
    return n ?? 0;
  };
  return {
    visits: await count("campaign_visits"),
    participants: await count("game_sessions"),
    completed: await count("game_sessions", ["status", "completed"]),
    rewards: await count("rewards"),
    redemptions: await count("redemptions"),
  };
}

async function main() {
  const t0 = Date.now();
  console.log(`Sterg toate datele din ${new URL(url!).host} ...`);
  await wipe();

  await insertAll("events", [
    { id: IDS.demoEvent, name: DEMO_EVENT_NAME },
    { id: IDS.simEvent, name: SIM_EVENT_NAME, starts_at: iso(SIM.start), ends_at: iso(SIM.start + 8 * HOUR) },
  ]);
  await insertAll("sponsors", [{ id: IDS.sponsor, name: SPONSOR_NAME }]);
  await seedDemo();
  await seedSimulation();

  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const links = (id: string) =>
    [`  fan:       ${base}/c/${id}`, `  stage:     ${base}/stage/${id}`, `  analytics: ${base}/analytics/${id}`].join("\n");

  const demo = await funnel(IDS.demoCampaign);
  const sim = await funnel(IDS.simCampaign);
  const cost = sim.redemptions ? (ACTIVATION_PRICE_EUR / sim.redemptions).toFixed(2) : "-";

  console.log(`\nDemo: "${FALLBACK_CAMPAIGN.name}" (active, stoc ${DEMO_REWARD_STOCK})\n${links(IDS.demoCampaign)}`);
  console.log(`  date: ${JSON.stringify(demo)}`);
  console.log(`\n${SIM_CAMPAIGN_NAME} (completed)\n${links(IDS.simCampaign)}`);
  console.log(`  date: ${JSON.stringify(sim)}, ${cost} EUR / validare`);
  console.log(`\nBooth: ${base}/redeem   Organizer: ${base}/organizer`);
  if (FALLBACK_IS_PLACEHOLDER) {
    console.log("\n!! Intrebarile sunt PROVIZORII (nu din docs/facts/). Inlocuieste-le in src/lib/fallback-campaign.ts inainte de demo.");
  }
  console.log(`\nGata in ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
}

main().catch((err) => {
  console.error("Seed esuat:", err instanceof Error ? err.message : err);
  process.exit(1);
});

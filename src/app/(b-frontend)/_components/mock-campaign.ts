import type { CreateCampaignInput, JoinCampaignResult, LeaderboardResult, PublicCampaign, RecordVisitResult, SubmitAnswer, SubmitGameResult, Team } from "@/lib/types";
import { ApiError } from "./api-error";
import { festivals, labels } from "./app/band";
import { capital, template } from "./mock";

// DATE DEMO: ține locul serverului pentru /c/:id. Totul stă în browser, deci și răspunsurile corecte ajung aici.
// Pe server ele nu pleacă niciodată înainte de trimitere, iar scorul se calculează acolo.

export const DEMO_CAMPAIGN = "demo", DEMO_SIMULATION = "simulare";
type Session = { sessionId: string; label: string; team: Team; start: number; time?: number; result?: SubmitGameResult };
/** `at`: de când intră jucătorii simulați. */
type Saved = { on: boolean; at?: number; used: number; sessions: Record<string, Session> };

const key = (id: string) => `bopit.demo.${id}`;
const load = <T,>(name: string): T | null => { try { return JSON.parse(localStorage.getItem(name) ?? "null"); } catch { return null; } };
const memory = new Map<string, Saved>();
export const server = (id: string): Saved => load<Saved>(`${key(id)}.server`) ?? memory.get(id) ?? { on: id === DEMO_CAMPAIGN, used: 0, sessions: {} };
function keep(id: string, saved: Saved) {
  memory.set(id, saved);
  try { localStorage.setItem(`${key(id)}.server`, JSON.stringify(saved)); } catch {}
}

/** Fără semnal, și demo-ul se poartă ca rețeaua: nu răspunde. */
async function reach(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
  if (!navigator.onLine) throw new TypeError("Fără semnal");
}

export function campaign(id: string): CreateCampaignInput {
  if (id === DEMO_SIMULATION) {
    const base = campaign(DEMO_CAMPAIGN);
    return { ...base, campaign: { ...base.campaign, name: "SIMULARE: o zi de festival, 155.000 de oameni", rewardStock: 0 } };
  }
  if (id === DEMO_CAMPAIGN) {
    const draft = template({ eventName: festivals[0].name, sponsorName: "Red Bull", rewardTitle: "Un Red Bull", artistName: "Nova Kane", objective: "", factSheet: "" });
    return { eventId: festivals[0].prefix, sponsorId: "red bull", campaign: { ...draft, instructions: `${draft.instructions} Premiul se dă doar de la 18 ani.`, objective: "", rewardStock: 120, rewardAgeRestricted: true, activationPriceEur: 2500 } };
  }
  const made = load<CreateCampaignInput>(key(id));
  if (!made) throw new ApiError("NOT_FOUND", "Campaign not found.");
  return made;
}
const sponsorOf = (id: string) => festivals.flatMap((f) => f.games.map((g) => g.brand)).find((b) => b.toLowerCase() === id) ?? capital(id);

export const turnOn = (id: string) => keep(id, { ...server(id), on: true, at: Date.now() });
export function resetCampaignDemo(id: string) { keep(id, { ...server(id), at: Date.now(), used: 0, sessions: {} }); }

export async function getCampaign(id: string): Promise<PublicCampaign> {
  await reach(250);
  const { campaign: c, sponsorId } = campaign(id), s = server(id);
  return {
    id, name: c.name, description: c.description, instructions: c.instructions, status: id === DEMO_SIMULATION ? "completed" : s.on ? "active" : "draft",
    sponsorName: sponsorOf(sponsorId), sponsorLogoUrl: null, rewardTitle: c.rewardTitle,
    rewardsLeft: stockLeft(id),
  };
}

/** Premiile câștigate de jucătorii simulați ies din același stoc. */
export const crowdWins = (id: string) => { const need = campaign(id).campaign.rewardScoreThreshold; return others(id).filter((p) => p.score >= need).length; };
export function stockLeft(id: string) {
  const stock = campaign(id).campaign.rewardStock;
  return stock === null ? null : Math.max(0, stock - server(id).used - crowdWins(id));
}

const visits = new Set<string>();
export async function recordVisit(id: string, device: string): Promise<RecordVisitResult> {
  await reach(100);
  const recorded = !visits.has(id + device);
  visits.add(id + device);
  return { recorded };
}

export async function joinCampaign(id: string, device: string): Promise<JoinCampaignResult> {
  await reach(450);
  const { campaign: c } = campaign(id), s = server(id);
  if (!s.on) throw new ApiError("CAMPAIGN_NOT_ACTIVE", "Campaign is not active.");
  const session = (s.sessions[device] ??= {
    sessionId: `${id}.${device}`, start: Date.now(), team: Object.keys(s.sessions).length % 2 ? "right" : "left",
    label: `${labels[Math.floor(Math.random() * labels.length)]} ${10 + Math.floor(Math.random() * 90)}`,
  });
  keep(id, s);
  return {
    anonymousSessionId: device, participantId: device, playerLabel: session.label, sessionId: session.sessionId, team: session.team, result: session.result ?? null,
    questions: c.questions.map((q) => ({ id: `${id}-${q.position}`, position: q.position, prompt: q.prompt, options: q.options, points: q.points })),
  };
}

type Player = { label: string; team: Team; score: number; time: number };
const names = [...labels, "Cosmic Moose", "Mango Shark", "Echo Badger", "Lunar Crab", "Pixel Heron", "Jolly Yak", "Hazy Tiger"];
const SCORES = [30, 40, 20, 40, 10, 30, 50, 20, 40, 30, 50];
/** Jucători simulați, ca ecranul de scenă să se miște și fără public: intră câte unul la șapte secunde. */
export function others(id: string): Player[] {
  const s = server(id);
  if (!s.on) return [];
  if (!s.at) keep(id, { ...s, at: (s.at = Date.now()) });
  const { rewardStock } = campaign(id).campaign;
  // Publicul simulat ia cel mult jumătate din stoc, ca să rămână premii pentru cine joacă.
  const n = Math.min(90, rewardStock === null ? 90 : Math.floor(rewardStock / 2), (id === DEMO_CAMPAIGN ? 24 : 0) + Math.floor((Date.now() - s.at) / 7000));
  return Array.from({ length: n }, (_, i) => ({ label: `${names[(i * 5) % names.length]} ${10 + ((i * 37) % 90)}`, team: i % 2 ? "right" : "left", score: SCORES[i % SCORES.length], time: 58 - ((i * 13) % 37) }));
}
const order = (x: Player, y: Player) => y.score - x.score || x.time - y.time;

export async function getLeaderboard(id: string): Promise<LeaderboardResult> {
  await reach(150);
  campaign(id); // aruncă NOT_FOUND
  const crowd = others(id), joined = Object.values(server(id).sessions);
  const done = joined.flatMap((x): Player[] => (x.result ? [{ label: x.label, team: x.team, score: x.result.score, time: x.time ?? 60 }] : []));
  const ranked = [...crowd, ...done].sort(order);
  return {
    totalParticipants: crowd.length + joined.length,
    entries: ranked.slice(0, 10).map((p, i) => ({ rank: i + 1, playerLabel: p.label, score: p.score })),
    teams: (["left", "right"] as const).map((team) => ({
      team, totalScore: ranked.filter((p) => p.team === team).reduce((n, p) => n + p.score, 0), players: [...crowd, ...joined].filter((p) => p.team === team).length,
    })),
  };
}

export async function submitAnswers(sessionId: string, answers: SubmitAnswer[]): Promise<SubmitGameResult> {
  await reach(900);
  const at = sessionId.indexOf("."), id = sessionId.slice(0, at), device = sessionId.slice(at + 1);
  const { campaign: c } = campaign(id), s = server(id), session = s.sessions[device];
  if (!session) throw new ApiError("NOT_FOUND", "Session not found.");
  if (session.result) return session.result; // a doua trimitere primește același răspuns și același cod
  const picked = new Map(answers.map((a) => [a.questionId, a.selectedOptionIndex]));
  if (picked.size !== c.questions.length || c.questions.some((q) => q.options[picked.get(`${id}-${q.position}`) ?? -1] === undefined)) throw new ApiError("INVALID_ANSWERS", "Invalid answers.");
  const score = c.questions.reduce((n, q) => n + (picked.get(`${id}-${q.position}`) === q.correctOptionIndex ? q.points : 0), 0);
  const time = (Date.now() - session.start) / 1000, won = score >= c.rewardScoreThreshold, left = stockLeft(id) !== 0;
  const crowd = others(id);
  s.at ??= server(id).at;
  session.time = time;
  if (won && left) s.used++;
  session.result = {
    sessionId, status: "completed", playerLabel: session.label, score,
    rank: 1 + crowd.filter((o) => o.score > score || (o.score === score && o.time < time)).length,
    rewardStatus: !won ? "not_qualified" : left ? "issued" : "out_of_stock",
    reward: won && left ? { title: c.rewardTitle, token: makeReward(c.rewardTitle, c.rewardAgeRestricted), ageRestricted: c.rewardAgeRestricted, expiresAt: null } : null,
  };
  keep(id, s);
  return session.result;
}

// Codul demo poartă numele premiului, ca standul să-l recunoască de pe alt telefon. Codul adevărat e un șir fără înțeles.
const START = "DEMO-C.";
function makeReward(title: string, adult: boolean) {
  const text = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([title, adult ? 1 : 0]))));
  return `${START}${text.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.${Math.random().toString(36).slice(2, 10)}`;
}
export function readReward(token: string): { title: string; adult: boolean; late?: boolean } | null {
  if (!token.startsWith(START)) return null;
  try {
    const [text, mark] = token.slice(START.length).split(".");
    const [title, adult] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    return mark && typeof title === "string" ? { title, adult: Boolean(adult) } : null;
  } catch { return null; }
}

import type { CampaignStats, OrganizerOptions, SponsorReport } from "@/lib/types";
import { campaign, crowdWins, DEMO_CAMPAIGN, DEMO_SIMULATION, others, server, stockLeft } from "./mock-campaign";
import { USED } from "./mock-booth";

// DATE DEMO pentru pagina sponsorului: aceleași definiții ca la GET /api/campaigns/:id/stats.

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const redeemed = (): string[] => { try { return JSON.parse(localStorage.getItem(USED) ?? "[]"); } catch { return []; } };

/** Aceleași cifre ca în campania SIMULARE de pe server. */
const simulation = { visits: 3100, players: 2000, done: 1850, rewards: 1300, taken: 1000, score: 31.2, late: 40 };

function count(id: string) {
  if (id === DEMO_SIMULATION) return simulation;
  const crowd = others(id), mine = Object.values(server(id).sessions), done = mine.flatMap((s) => (s.result ? [s.result] : []));
  const used = new Set(redeemed()), scores = [...crowd.map((p) => p.score), ...done.map((r) => r.score)], wins = crowdWins(id);
  return {
    visits: Math.ceil(crowd.length * 1.35) + mine.length, players: crowd.length + mine.length, done: scores.length,
    rewards: wins + done.filter((r) => r.reward).length,
    taken: Math.floor(wins * 0.6) + done.filter((r) => r.reward && used.has(r.reward.token)).length,
    score: scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length, 1) : 0,
    late: done.filter((r) => r.rewardStatus === "out_of_stock").length,
  };
}

export async function getStats(id: string): Promise<CampaignStats> {
  await wait(250);
  const price = campaign(id).campaign.activationPriceEur, n = count(id); // aruncă NOT_FOUND
  return {
    campaignVisits: n.visits, uniqueParticipants: n.players, completedActivities: n.done, rewardsUnlocked: n.rewards, verifiedRedemptions: n.taken,
    averageScore: n.score, redemptionRate: n.rewards ? round(n.taken / n.rewards, 4) : 0, rewardsOutOfStock: n.late, rewardStockRemaining: stockLeft(id),
    activationPriceEur: price, costPerVerifiedRedemptionEur: price && n.taken ? round(price / n.taken, 2) : null, isSimulation: id === DEMO_SIMULATION,
  };
}

export async function getCampaigns(id: string): Promise<OrganizerOptions["campaigns"]> {
  return [...new Set([id, DEMO_CAMPAIGN, DEMO_SIMULATION])].map((x) => ({
    id: x, name: campaign(x).campaign.name, status: x === DEMO_SIMULATION ? "completed" : "active", isSimulation: x === DEMO_SIMULATION,
  }));
}

/** Șablon din aceleași cifre, nu AI. Pe server, textul îl scrie AI-ul și fiecare număr e verificat. */
export async function getReport(id: string): Promise<SponsorReport> {
  await wait(1200);
  const s = await getStats(id), { name } = campaign(id).campaign, n = (x: number) => x.toLocaleString("ro-RO");
  return {
    source: "fallback",
    summary: [
      `Campania „${name}”: vizite ${n(s.campaignVisits)}, jucători ${n(s.uniqueParticipants)}, jocuri terminate ${n(s.completedActivities)}, premii câștigate ${n(s.rewardsUnlocked)}, premii ridicate la stand ${n(s.verifiedRedemptions)}.`,
      ...(s.isSimulation ? ["Cifrele provin dintr-o simulare, nu dintr-un eveniment real."] : []),
      "O validare la stand dovedește că premiul a fost ridicat, nu că s-a făcut o vânzare.",
    ].join(" "),
    highlights: [
      `Jocuri terminate: ${n(s.completedActivities)}, din ${n(s.uniqueParticipants)} începute.`,
      `Premii ridicate la stand: ${n(s.verifiedRedemptions)}, din ${n(s.rewardsUnlocked)} câștigate.`,
      ...(s.costPerVerifiedRedemptionEur === null ? [] : [`Cost pentru un premiu ridicat: ${n(s.costPerVerifiedRedemptionEur)} euro.`]),
    ],
    recommendations: [
      "Amintește de pe scenă unde e standul, ca premiile câștigate să fie și ridicate.",
      s.rewardsOutOfStock ? `Pregătește mai multe premii: ${n(s.rewardsOutOfStock)} câștigători au venit după ce stocul s-a terminat.` : "Ține stocul de premii peste numărul de câștigători așteptat.",
    ],
  };
}

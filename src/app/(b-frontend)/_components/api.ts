import type {
  ApiResponse, CampaignDraft, CampaignStats, SponsorReport, CampaignDraftInput, CreateCampaignInput, CreateCampaignResult, OrganizerOptions,
  JoinCampaignResult, LeaderboardResult, PublicCampaign, RecordVisitResult, RedeemRewardInput, RedemptionResult, SubmitAnswer, SubmitGameResult,
} from "@/lib/types";
import { ApiError } from "./api-error";
import * as mock from "./mock";
import * as booth from "./mock-booth";
import * as quiz from "./mock-campaign";
import * as numbers from "./mock-stats";

// Singurul loc prin care ecranele cer date. Rutele urmează docs/API_CONTRACT.md.
// Serverul lucrează doar cu id-uri UUID. Orice alt id (/c/demo, campaniile de probă) rămâne în browser, pe date demo.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isDemo = (id: string) => !UUID.test(id);

async function call<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST", timeout = 20_000): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout), // AI-ul are 10 s pe server, apoi vine varianta de rezervă
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (json.error) throw new ApiError(json.error.code, json.error.message);
  return json.data as T;
}

export const getOrganizerOptions = (demo = false): Promise<OrganizerOptions> =>
  demo ? mock.organizerOptions() : call("/organizer/options");

export const draftCampaign = (input: CampaignDraftInput, demo: boolean): Promise<CampaignDraft> =>
  demo ? mock.draftCampaign(input) : call("/ai/campaign-draft", input);

export const createCampaign = (input: CreateCampaignInput): Promise<CreateCampaignResult> =>
  isDemo(input.eventId) ? mock.createCampaign(input) : call("/campaigns", input);

export const activateCampaign = (id: string): Promise<{ campaignId: string; status: "active"; joinUrl: string }> =>
  isDemo(id) ? mock.activateCampaign(id).then((done) => { quiz.turnOn(id); return done; }) : call(`/campaigns/${id}/activate`, undefined, "POST");

// Pagina fanului. În mulțime semnalul e slab, deci renunță la 10 s și încearcă din nou.
export const getCampaign = (id: string): Promise<PublicCampaign> =>
  isDemo(id) ? quiz.getCampaign(id) : call<{ campaign: PublicCampaign }>(`/campaigns/${id}/public`, undefined, "GET", 10_000).then((d) => d.campaign);
export const recordVisit = (id: string, anonymousSessionId: string): Promise<RecordVisitResult> =>
  isDemo(id) ? quiz.recordVisit(id, anonymousSessionId) : call(`/campaigns/${id}/visit`, { anonymousSessionId }, "POST", 10_000);
export const joinCampaign = (id: string, anonymousSessionId: string): Promise<JoinCampaignResult> =>
  isDemo(id) ? quiz.joinCampaign(id, anonymousSessionId) : call(`/campaigns/${id}/join`, { anonymousSessionId }, "POST", 10_000);
export const submitAnswers = (sessionId: string, answers: SubmitAnswer[]): Promise<SubmitGameResult> =>
  isDemo(sessionId) ? quiz.submitAnswers(sessionId, answers) : call(`/sessions/${sessionId}/submit`, { answers }, "POST", 10_000);
/** Ecranul de scenă întreabă la trei secunde, deci renunță repede și reia la tura următoare. */
export const getLeaderboard = (id: string): Promise<LeaderboardResult> =>
  isDemo(id) ? quiz.getLeaderboard(id) : call(`/campaigns/${id}/leaderboard`, undefined, "GET", 8_000);
export { DEMO_CAMPAIGN, resetCampaignDemo } from "./mock-campaign";

/** Pagina sponsorului. Raportul durează până la 12 s pe server, deci se cere doar la apăsarea butonului. */
export const getStats = (id: string): Promise<CampaignStats> =>
  isDemo(id) ? numbers.getStats(id) : call(`/campaigns/${id}/stats`, undefined, "GET", 10_000);
export const getReport = (id: string): Promise<SponsorReport> =>
  isDemo(id) ? numbers.getReport(id) : call(`/campaigns/${id}/report`, undefined, "POST", 30_000);
export const getCampaigns = (id: string): Promise<OrganizerOptions["campaigns"]> =>
  isDemo(id) ? numbers.getCampaigns(id) : getOrganizerOptions().then((o) => o.campaigns);

/** Standul de probă, fără PIN. Are sub șase caractere, deci nu poate fi un PIN adevărat. */
export const DEMO_BOOTH = "demo";
/** Codurile din aplicația fanului (/app) și din /c/demo nu există pe server: nu dau dreptul la un premiu adevărat. */
export const isDemoCode = (token: string) => /^demo-/i.test(token);
/** Standul așteaptă cu omul în față, deci renunță mai repede. */
export const redeemReward = (input: RedeemRewardInput): Promise<RedemptionResult> =>
  input.pin === DEMO_BOOTH || isDemoCode(input.token) ? booth.redeemReward(input.token) : call("/rewards/redeem", input, "POST", 8_000);
export { ApiError };
export { demoCodes, resetBoothDemo } from "./mock-booth";

// Contul de fan. Contractul nu are încă rute pentru program, știri și jocuri, deci vin doar din datele demo.
export { artistById, artists, demoSeconds, encoreVotes, getGame, news, ranking, stages, submitGame } from "./mock-fan";
export { battleOf, HOLD, makeCode, offerById, standById, standOf, stands } from "./mock-stands";
export type { Battle, CanId, Offer, Stand } from "./mock-stands";
export { anyDrop, dealDrop, dropGrades, dropPrompt, dropPromptCount, dropRanking, findRival, judgeDrop, rareDrop, rivalDrop } from "./mock-drop";
export type { DropPrompt, DropRival, DropVerdict } from "./mock-drop";
export type { Artist, GameResult, Player, Round, StageId } from "./mock-fan";

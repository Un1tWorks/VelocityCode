import type {
  ApiResponse, CampaignDraft, CampaignDraftInput, CreateCampaignInput, CreateCampaignResult, OrganizerOptions,
  JoinCampaignResult, LeaderboardResult, PublicCampaign, RecordVisitResult, RedeemRewardInput, RedemptionResult, SubmitAnswer, SubmitGameResult,
} from "@/lib/types";
import { ApiError } from "./api-error";
import * as mock from "./mock";
import * as booth from "./mock-booth";
import * as quiz from "./mock-campaign";

// Singurul loc prin care ecranele cer date. Rutele urmează docs/API_CONTRACT.md.
// Când API-ul lui A răspunde, IS_DEMO devine false și nu se schimbă nimic altceva.
export const IS_DEMO: boolean = true;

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

export const getOrganizerOptions = (): Promise<OrganizerOptions> =>
  IS_DEMO ? mock.organizerOptions() : call("/organizer/options");

export const draftCampaign = (input: CampaignDraftInput): Promise<CampaignDraft> =>
  IS_DEMO ? mock.draftCampaign(input) : call("/ai/campaign-draft", input);

export const createCampaign = (input: CreateCampaignInput): Promise<CreateCampaignResult> =>
  IS_DEMO ? mock.createCampaign(input) : call("/campaigns", input);

export const activateCampaign = (id: string): Promise<{ campaignId: string; status: "active"; joinUrl: string }> =>
  IS_DEMO ? mock.activateCampaign(id).then((done) => { quiz.turnOn(id); return done; }) : call(`/campaigns/${id}/activate`, undefined, "POST");

// Pagina fanului. În mulțime semnalul e slab, deci renunță la 10 s și încearcă din nou.
export const getCampaign = (id: string): Promise<PublicCampaign> =>
  IS_DEMO ? quiz.getCampaign(id) : call<{ campaign: PublicCampaign }>(`/campaigns/${id}/public`, undefined, "GET", 10_000).then((d) => d.campaign);
export const recordVisit = (id: string, anonymousSessionId: string): Promise<RecordVisitResult> =>
  IS_DEMO ? quiz.recordVisit(id, anonymousSessionId) : call(`/campaigns/${id}/visit`, { anonymousSessionId }, "POST", 10_000);
export const joinCampaign = (id: string, anonymousSessionId: string): Promise<JoinCampaignResult> =>
  IS_DEMO ? quiz.joinCampaign(id, anonymousSessionId) : call(`/campaigns/${id}/join`, { anonymousSessionId }, "POST", 10_000);
export const submitAnswers = (sessionId: string, answers: SubmitAnswer[]): Promise<SubmitGameResult> =>
  IS_DEMO ? quiz.submitAnswers(sessionId, answers) : call(`/sessions/${sessionId}/submit`, { answers }, "POST", 10_000);
/** Ecranul de scenă întreabă la trei secunde, deci renunță repede și reia la tura următoare. */
export const getLeaderboard = (id: string): Promise<LeaderboardResult> =>
  IS_DEMO ? quiz.getLeaderboard(id) : call(`/campaigns/${id}/leaderboard`, undefined, "GET", 8_000);
export { DEMO_CAMPAIGN, resetCampaignDemo } from "./mock-campaign";

/** Standul așteaptă cu omul în față, deci renunță mai repede. */
export const redeemReward = (input: RedeemRewardInput): Promise<RedemptionResult> =>
  IS_DEMO ? booth.redeemReward(input) : call("/rewards/redeem", input, "POST", 8_000);
export { ApiError };
export { DEMO_PIN, demoCodes, resetBoothDemo } from "./mock-booth";

// Contul de fan. Contractul nu are încă rute pentru program, știri și jocuri, deci vin doar din datele demo.
export { artistById, artists, demoSeconds, encoreVotes, getGame, news, ranking, stages, submitGame } from "./mock-fan";
export { battleOf, HOLD, makeCode, offerById, standById, standOf, stands } from "./mock-stands";
export type { Battle, CanId, Offer, Stand } from "./mock-stands";
export { anyDrop, dealDrop, dropGrades, dropPrompt, dropPromptCount, dropRanking, findRival, judgeDrop, rareDrop, rivalDrop } from "./mock-drop";
export type { DropPrompt, DropRival, DropVerdict } from "./mock-drop";
export type { Artist, GameResult, Player, Round, StageId } from "./mock-fan";

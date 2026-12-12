/** Shared STAGEPLAY MVP types. Keep API DTOs in camelCase. */

export type UUID = string;

export type CampaignStatus = "draft" | "active" | "paused" | "completed";
export type GameType = "quiz";
export type GameSessionStatus = "in_progress" | "completed";
export type RewardStatus = "issued" | "redeemed" | "expired";
export type Team = "left" | "right";
/** Outcome of a submit for the reward: issued, qualified but stock is 0, or score below threshold. */
export type SubmitRewardStatus = "issued" | "out_of_stock" | "not_qualified";
export type AiSource = "ai" | "fallback";

export interface OrganizerOptions {
  events: { id: UUID; name: string }[];
  sponsors: { id: UUID; name: string }[];
  campaigns: { id: UUID; name: string; status: CampaignStatus; isSimulation: boolean }[];
}

export interface CampaignDraftInput {
  eventName: string;
  artistName: string;
  sponsorName: string;
  objective: string;
  rewardTitle: string;
  /** Verified facts written by a human. Questions may use only these facts. */
  factSheet: string;
}

export interface EventInput {
  name: string;
  location?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface SponsorInput {
  name: string;
  logoUrl?: string | null;
  brandInformation?: string;
}

export interface QuestionDraft {
  position: number;
  prompt: string;
  options: string[];
  /** Server-side only. Never return this field to a fan before submission. */
  correctOptionIndex: number;
  points: number;
}

export interface PublicQuestion {
  id: UUID;
  position: number;
  prompt: string;
  options: string[];
  points: number;
}

export interface CampaignDraft {
  source: AiSource;
  name: string;
  description: string;
  instructions: string;
  rewardTitle: string;
  rewardScoreThreshold: number;
  stageHeadline: string;
  questions: QuestionDraft[];
}

export interface CreateCampaignInput {
  /** From GET /api/organizer/options (seeded). */
  eventId: UUID;
  sponsorId: UUID;
  campaign: {
    name: string;
    description: string;
    objective: string;
    instructions: string;
    rewardTitle: string;
    rewardDescription?: string;
    rewardScoreThreshold: number;
    /** null = unlimited */
    rewardStock: number | null;
    rewardAgeRestricted: boolean;
    activationPriceEur: number | null;
    questions: QuestionDraft[];
  };
}

export interface CreateCampaignResult {
  campaignId: UUID;
  status: "draft";
  joinUrl: string;
}

export interface PublicCampaign {
  id: UUID;
  name: string;
  description: string;
  instructions: string;
  status: CampaignStatus;
  sponsorName: string;
  sponsorLogoUrl: string | null;
  rewardTitle: string;
  /** null = unlimited stock */
  rewardsLeft: number | null;
}

export interface JoinCampaignInput {
  /** Device id: crypto.randomUUID() kept in localStorage. Required. */
  anonymousSessionId: string;
}

export interface JoinCampaignResult {
  anonymousSessionId: string;
  participantId: UUID;
  /** Server-generated display name, e.g. "Neon Fox 42". Shown on the result screen and the leaderboard. */
  playerLabel: string;
  sessionId: UUID;
  team: Team;
  questions: PublicQuestion[];
  /** Filled when this device already completed the session: the same response submit returned. */
  result: SubmitGameResult | null;
}

export interface SubmitAnswer {
  questionId: UUID;
  selectedOptionIndex: number;
}

export interface SubmitGameInput {
  answers: SubmitAnswer[];
}

/** Submit is idempotent: a repeated submit on a completed session returns this same object, token included. */
export interface SubmitGameResult {
  sessionId: UUID;
  status: "completed";
  playerLabel: string;
  score: number;
  rank: number;
  rewardStatus: SubmitRewardStatus;
  reward: {
    title: string;
    token: string;
    ageRestricted: boolean;
    expiresAt: string | null;
  } | null;
}

export interface RecordVisitInput {
  anonymousSessionId: string;
}

/** false when this device was already counted for the campaign */
export interface RecordVisitResult {
  recorded: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  playerLabel: string;
  score: number;
}

export interface TeamScore {
  team: Team;
  totalScore: number;
  players: number;
}

/** Order: score desc, duration (server) asc, completedAt asc. */
export interface LeaderboardResult {
  totalParticipants: number;
  entries: LeaderboardEntry[];
  teams: TeamScore[];
}

export interface RedeemRewardInput {
  token: string;
  pin: string;
}

export type RedemptionStatus = "redeemed" | "already_redeemed" | "expired" | "invalid";

/** All four statuses arrive as HTTP 200 in `data`. Only a wrong PIN, a locked client (429) or a bad body is an ApiFailure. */
export interface RedemptionResult {
  status: RedemptionStatus;
  message: string;
  /** null for "invalid" */
  rewardTitle: string | null;
  /** true: the booth shows "VERIFICA ACTUL" before handing the reward */
  ageRestricted: boolean | null;
  /**
   * Sponsor of the reward's campaign; null for "invalid". The server always sends it.
   * Optional in the type only until B's mocks set it (then A makes it required).
   */
  sponsorName?: string | null;
}

export interface CampaignStats {
  campaignVisits: number;
  uniqueParticipants: number;
  completedActivities: number;
  rewardsUnlocked: number;
  verifiedRedemptions: number;
  averageScore: number;
  redemptionRate: number;
  rewardsOutOfStock: number;
  rewardStockRemaining: number | null;
  activationPriceEur: number | null;
  costPerVerifiedRedemptionEur: number | null;
  isSimulation: boolean;
}

export interface SponsorReport {
  source: AiSource;
  summary: string;
  highlights: string[];
  recommendations: string[];
}

/** GET /api/health (ops only). Env vars as booleans, never their values. */
export interface HealthResult {
  database: "ok" | "error";
  /** Row count per table; null when the table did not answer. */
  tables: Record<string, number | null>;
  /** "invalid" when redeem_reward answers (the probe hash matches no reward). */
  redeemRewardProbe: string | null;
  env: { supabase: boolean; rewardTokenSecret: boolean; boothPin: boolean; aiKey: boolean };
}

export interface ApiSuccess<T> {
  data: T;
  error: null;
}

export interface ApiFailure {
  data: null;
  error: {
    code: string;
    message: string;
    /** Only on 429 TOO_MANY_PIN_ATTEMPTS: seconds until the booth may try a PIN again. */
    retryAfterSeconds?: number;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

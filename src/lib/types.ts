/** Shared STAGEPLAY MVP types. Keep API DTOs in camelCase. */

export type UUID = string;

export type CampaignStatus = "draft" | "active" | "paused" | "completed";
export type GameType = "quiz";
export type GameSessionStatus = "in_progress" | "completed";
export type RewardStatus = "issued" | "redeemed" | "expired";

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
  name: string;
  description: string;
  instructions: string;
  rewardTitle: string;
  questions: QuestionDraft[];
}

export interface CreateCampaignInput {
  event: EventInput;
  sponsor: SponsorInput;
  campaign: {
    name: string;
    description: string;
    objective: string;
    instructions: string;
    rewardTitle: string;
    rewardDescription?: string;
    rewardScoreThreshold: number;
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
}

export interface JoinCampaignInput {
  anonymousSessionId?: string;
}

export interface JoinCampaignResult {
  anonymousSessionId: string;
  participantId: UUID;
  /** Server-generated display name, e.g. "Neon Fox 42". Shown on the result screen and the leaderboard. */
  playerLabel: string;
  sessionId: UUID;
  questions: PublicQuestion[];
}

export interface SubmitAnswer {
  questionId: UUID;
  selectedOptionIndex: number;
}

export interface SubmitGameInput {
  answers: SubmitAnswer[];
}

export interface SubmitGameResult {
  sessionId: UUID;
  status: "completed";
  score: number;
  reward: {
    unlocked: true;
    title: string;
    token: string;
  } | null;
}

export interface RecordVisitInput {
  anonymousSessionId?: string;
}

export interface RecordVisitResult {
  recorded: true;
}

export interface LeaderboardEntry {
  rank: number;
  playerLabel: string;
  score: number;
}

export interface LeaderboardResult {
  totalParticipants: number;
  entries: LeaderboardEntry[];
}

export interface RedeemRewardInput {
  token: string;
  pin: string;
}

export type RedemptionStatus = "redeemed" | "already_redeemed" | "expired" | "invalid";

/** All four statuses arrive as HTTP 200 in `data`. Only a wrong PIN or a bad body is an ApiFailure. */
export interface RedemptionResult {
  status: RedemptionStatus;
  message: string;
}

export interface CampaignStats {
  campaignVisits: number;
  uniqueParticipants: number;
  completedActivities: number;
  rewardsUnlocked: number;
  verifiedRedemptions: number;
  averageScore: number;
  redemptionRate: number;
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
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

import "server-only";
import type { CampaignDraft } from "@/lib/types";

/**
 * Fallback campaign: used by the seed (demo campaign) and by POST /api/ai/campaign-draft
 * when the AI fails. Server-only: it contains correctOptionIndex.
 *
 * PROVIZORIU: docs/facts/ has no checked artist fact sheet yet, so these are generic
 * music questions, NOT facts about any artist. When the content team adds
 * docs/facts/<artist>.md and two people have checked the quiz, replace the questions
 * with ones taken only from that sheet and set FALLBACK_IS_PLACEHOLDER to false.
 */
export const FALLBACK_IS_PLACEHOLDER = true;

export const FALLBACK_CAMPAIGN: CampaignDraft = {
  source: "fallback",
  name: "Quiz muzical (intrebari provizorii)",
  description: "Cinci intrebari rapide. Premiul se ridica de la standul sponsorului.",
  instructions: "Raspunde la 5 intrebari. Cu 30 de puncte sau mai mult castigi un premiu.",
  rewardTitle: "Premiu de la standul sponsorului",
  rewardScoreThreshold: 30,
  stageHeadline: "Scaneaza, joaca, castiga",
  questions: [
    {
      position: 1,
      prompt: "Cate clape are un pian standard?",
      options: ["76", "88", "92", "100"],
      correctOptionIndex: 1,
      points: 10,
    },
    {
      position: 2,
      prompt: "Cate corzi are o chitara clasica standard?",
      options: ["4", "5", "6", "7"],
      correctOptionIndex: 2,
      points: 10,
    },
    {
      position: 3,
      prompt: "Ce inseamna BPM in muzica?",
      options: ["Beats per minute", "Bass per mix", "Best playlist mode", "Band power meter"],
      correctOptionIndex: 0,
      points: 10,
    },
    {
      position: 4,
      prompt: "Cati muzicieni canta intr-un cvartet?",
      options: ["2", "3", "4", "5"],
      correctOptionIndex: 2,
      points: 10,
    },
    {
      position: 5,
      prompt: "Ce cere semnul \"forte\" (f) intr-o partitura?",
      options: ["Sa canti tare", "Sa canti incet", "Sa canti repede", "Sa faci o pauza"],
      correctOptionIndex: 0,
      points: 10,
    },
  ],
};

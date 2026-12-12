import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api-response";
import { appUrl } from "@/lib/app-url";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { CreateCampaignInput, CreateCampaignResult } from "@/lib/types";

const QuestionSchema = z
  .object({
    position: z.number().int().min(1),
    prompt: z.string().trim().min(1).max(300),
    options: z.array(z.string().trim().min(1).max(120)).min(2).max(6),
    correctOptionIndex: z.number().int().min(0),
    points: z.number().int().min(0).max(1000),
  })
  .refine((q) => q.correctOptionIndex < q.options.length, {
    message: "correctOptionIndex must point to an existing option",
    path: ["correctOptionIndex"],
  });

const CreateSchema = z.object({
  eventId: z.guid(),
  sponsorId: z.guid(),
  campaign: z
    .object({
      name: z
        .string()
        .trim()
        .min(1)
        .max(120)
        .refine((n) => !n.toUpperCase().startsWith("SIMULARE"), "Names starting with SIMULARE are reserved for the seed"),
      description: z.string().trim().max(1000),
      objective: z.string().trim().max(500),
      instructions: z.string().trim().max(1000),
      rewardTitle: z.string().trim().min(1).max(120),
      rewardDescription: z.string().trim().max(500).optional(),
      rewardScoreThreshold: z.number().int().min(0),
      rewardStock: z.number().int().min(0).nullable(),
      rewardAgeRestricted: z.boolean(),
      activationPriceEur: z.number().int().min(0).nullable(),
      questions: z.array(QuestionSchema).min(1).max(20),
    })
    .refine((c) => c.rewardScoreThreshold <= c.questions.reduce((sum, q) => sum + q.points, 0), {
      message: "rewardScoreThreshold is higher than the maximum score",
      path: ["rewardScoreThreshold"],
    }),
});

/** POST /api/campaigns: creates a DRAFT campaign with its questions. Hackathon demo surface, no auth. */
export async function POST(request: Request) {
  const body = await readJson(request, CreateSchema);
  if (!body.ok) return body.response;
  const input: CreateCampaignInput = body.data; // fails to compile if the schema drifts from the shared type
  const c = input.campaign;

  try {
    const db = getSupabaseAdmin();
    const { data: created, error } = await db
      .from("campaigns")
      .insert({
        event_id: input.eventId,
        sponsor_id: input.sponsorId,
        name: c.name,
        description: c.description,
        objective: c.objective,
        instructions: c.instructions,
        game_type: "quiz",
        status: "draft",
        reward_title: c.rewardTitle,
        reward_description: c.rewardDescription ?? "",
        reward_score_threshold: c.rewardScoreThreshold,
        reward_stock: c.rewardStock,
        reward_age_restricted: c.rewardAgeRestricted,
        activation_price_eur: c.activationPriceEur,
      })
      .select("id")
      .single();
    if (error?.code === "23503") return fail("VALIDATION_ERROR", "Unknown event or sponsor", 400);
    if (error) throw new Error(`campaign insert: ${error.message}`);

    // Positions renumbered 1..n in the given order, so duplicates or gaps cannot break the unique index.
    const questions = [...c.questions]
      .sort((a, b) => a.position - b.position)
      .map((q, i) => ({
        campaign_id: created.id,
        position: i + 1,
        prompt: q.prompt,
        options: q.options,
        correct_option_index: q.correctOptionIndex,
        points: q.points,
      }));
    const { error: questionsError } = await db.from("game_questions").insert(questions);
    if (questionsError) {
      await db.from("campaigns").delete().eq("id", created.id); // no half-created campaign
      throw new Error(`questions insert: ${questionsError.message}`);
    }

    return ok<CreateCampaignResult>(
      { campaignId: created.id, status: "draft", joinUrl: `${appUrl(request)}/c/${created.id}` },
      201,
    );
  } catch (err) {
    console.error("[create campaign]", err);
    return fail("INTERNAL_ERROR", "Could not create the campaign", 500);
  }
}

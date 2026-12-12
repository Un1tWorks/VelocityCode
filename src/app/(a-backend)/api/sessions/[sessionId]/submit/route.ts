import { z } from "zod";
import { fail, ok, readJson } from "@/lib/api-response";
import {
  SESSION_COLUMNS,
  buildSubmitResult,
  idSchema,
  labelOf,
  loadCampaign,
  type SessionRow,
} from "@/lib/fan";
import { getSupabaseAdmin } from "@/lib/supabase-server";

// Shape only: unknown question ids and impossible option indexes are INVALID_ANSWERS (below), per the contract.
const SubmitSchema = z.object({
  answers: z
    .array(z.object({ questionId: z.string().max(100), selectedOptionIndex: z.number().int() }))
    .max(50),
});

type SessionWithLabel = SessionRow & { participants: { display_name: string | null } | null };

/**
 * POST /api/sessions/:sessionId/submit (idempotent). The server scores the answers.
 * A repeated submit on a completed session returns the same result (HTTP 200), token included.
 */
export async function POST(request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  if (!idSchema.safeParse(sessionId).success) return fail("NOT_FOUND", "Session not found", 404);
  const body = await readJson(request, SubmitSchema);
  if (!body.ok) return body.response;

  try {
    const db = getSupabaseAdmin();
    const { data: found, error: sessionError } = await db
      .from("game_sessions")
      .select(`${SESSION_COLUMNS},participants(display_name)`)
      .eq("id", sessionId)
      .maybeSingle();
    if (sessionError) throw new Error(`session: ${sessionError.message}`);
    if (!found) return fail("NOT_FOUND", "Session not found", 404);
    const session = found as unknown as SessionWithLabel;
    const label = labelOf(session);

    const campaign = await loadCampaign(session.campaign_id);
    if (!campaign) return fail("NOT_FOUND", "Campaign not found", 404);

    // Retry after a lost response: same result, the answers in the body are ignored.
    if (session.status === "completed") {
      return ok(await buildSubmitResult(campaign, session, label));
    }
    if (campaign.status !== "active") {
      return fail("CAMPAIGN_NOT_ACTIVE", "This campaign is not active", 409);
    }

    const { data: questions, error: questionsError } = await db
      .from("game_questions")
      .select("id,options,correct_option_index,points")
      .eq("campaign_id", campaign.id);
    if (questionsError) throw new Error(`questions: ${questionsError.message}`);
    const byId = new Map(
      (questions ?? []).map((q) => [
        q.id as string,
        q as { options: unknown[]; correct_option_index: number; points: number },
      ]),
    );

    let score = 0;
    const seen = new Set<string>();
    for (const answer of body.data.answers) {
      const question = byId.get(answer.questionId.toLowerCase());
      if (!question || seen.has(answer.questionId.toLowerCase())) {
        return fail("INVALID_ANSWERS", "Unknown or repeated question", 400);
      }
      if (answer.selectedOptionIndex < 0 || answer.selectedOptionIndex >= question.options.length) {
        return fail("INVALID_ANSWERS", "Option does not exist", 400);
      }
      seen.add(answer.questionId.toLowerCase());
      if (answer.selectedOptionIndex === question.correct_option_index) score += question.points;
    }

    // Completes the session only once: a concurrent submit that lost the race updates nothing.
    const { data: updated, error: updateError } = await db
      .from("game_sessions")
      .update({ status: "completed", score, completed_at: new Date().toISOString() })
      .eq("id", session.id)
      .eq("status", "in_progress")
      .select(SESSION_COLUMNS);
    if (updateError) throw new Error(`complete session: ${updateError.message}`);

    let completed = (updated?.[0] as SessionRow | undefined) ?? null;
    if (!completed) {
      const { data: again, error } = await db
        .from("game_sessions")
        .select(SESSION_COLUMNS)
        .eq("id", session.id)
        .single();
      if (error) throw new Error(`reload session: ${error.message}`);
      completed = again as SessionRow;
    }

    return ok(await buildSubmitResult(campaign, completed, label));
  } catch (err) {
    console.error("[submit]", err);
    return fail("INTERNAL_ERROR", "Could not submit the answers", 500);
  }
}

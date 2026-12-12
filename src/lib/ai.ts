import "server-only";
import type { z } from "zod";
import type { AiSource } from "@/lib/types";

/**
 * The one AI helper (campaign draft A7, sponsor report A8): Gemini REST call in JSON mode
 * with a schema, one 10 s deadline, strict zod validation, and the caller's fallback on ANY
 * failure. Never throws for AI reasons: the demo must work when the provider fails.
 * The key travels only in the x-goog-api-key header and is never logged.
 */
export const AI_TIMEOUT_MS = 10_000;
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const TRANSIENT_STATUS = new Set([429, 500, 502, 503, 504]);
/** At most two retries of a transient error, each only if at least RETRY_MIN_LEFT_MS of the 10 s is left. */
const RETRY_BACKOFF_MS = [300, 800];
const RETRY_MIN_LEFT_MS = 4_000;

/** Gemini responseSchema: the OpenAPI 3.0 subset with uppercase types. */
export interface GeminiSchema {
  type: "STRING" | "INTEGER" | "NUMBER" | "BOOLEAN" | "ARRAY" | "OBJECT";
  description?: string;
  properties?: Record<string, GeminiSchema>;
  required?: string[];
  propertyOrdering?: string[];
  items?: GeminiSchema;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  enum?: string[];
}

export function hasAiKey(): boolean {
  return !!process.env.AI_API_KEY?.trim();
}

/** Used when AI_MODEL is empty: Gemini's fastest stable model. */
export const DEFAULT_AI_MODEL = "gemini-3.5-flash-lite";

function aiConfig(): { key: string; model: string } | null {
  const key = process.env.AI_API_KEY?.trim();
  if (!key) return null;
  const model = process.env.AI_MODEL?.trim().replace(/^models\//, "") || DEFAULT_AI_MODEL;
  return { key, model };
}

/**
 * Thinking as low as the model allows (there is no full "off" on Gemini 3+).
 * Attempt 0: MINIMAL (Gemini 3+) / budget 0 (2.x). Attempt 1, after a 400 about thinking:
 * LOW (models without MINIMAL) / no thinking config (2.x models that need a budget).
 */
function thinkingConfig(model: string, attempt: 0 | 1): Record<string, unknown> | undefined {
  if (/^gemini-[12]\./.test(model)) return attempt === 0 ? { thinkingBudget: 0 } : undefined;
  return { thinkingLevel: attempt === 0 ? "MINIMAL" : "LOW" };
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    return String(body.error?.message ?? "").slice(0, 300);
  } catch {
    return "";
  }
}

export async function generateWithFallback<T>(opts: {
  /** For logs only, e.g. "campaign-draft". */
  label: string;
  system: string;
  prompt: string;
  responseSchema: GeminiSchema;
  /** Strict check (and shaping) of the model's JSON. Anything that fails it falls back. */
  validate: z.ZodType<T>;
  fallback: () => T;
  maxOutputTokens?: number;
}): Promise<{ source: AiSource; data: T }> {
  const started = Date.now();
  const toFallback = (reason: string) => {
    console.warn(`[ai:${opts.label}] fallback after ${Date.now() - started} ms: ${reason}`);
    return { source: "fallback" as const, data: opts.fallback() };
  };

  const config = aiConfig();
  if (!config) return toFallback("AI_API_KEY is not set");

  const deadline = AbortSignal.timeout(AI_TIMEOUT_MS);
  const post = (attempt: 0 | 1) => {
    const thinking = thinkingConfig(config.model, attempt);
    return fetch(`${GEMINI_URL}/${encodeURIComponent(config.model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": config.key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: opts.responseSchema,
          maxOutputTokens: opts.maxOutputTokens ?? 4096,
          ...(thinking ? { thinkingConfig: thinking } : {}),
        },
      }),
      signal: deadline,
      cache: "no-store",
    });
  };

  try {
    let level: 0 | 1 = 0;
    let res = await post(level);
    if (res.status === 400) {
      // A model that refuses the lowest thinking setting answers 400 at once: one retry, same deadline.
      const message = await errorMessage(res);
      if (!/thinking/i.test(message)) return toFallback(`HTTP 400 (${config.model}): ${message}`);
      level = 1;
      res = await post(level);
    }
    // Overloaded or rate limited (Gemini often answers 503 "high demand"): retry while time is left.
    for (const backoffMs of RETRY_BACKOFF_MS) {
      if (!TRANSIENT_STATUS.has(res.status) || Date.now() - started >= AI_TIMEOUT_MS - RETRY_MIN_LEFT_MS) break;
      console.warn(`[ai:${opts.label}] HTTP ${res.status} after ${Date.now() - started} ms, retrying`);
      await res.body?.cancel();
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
      res = await post(level);
    }
    if (!res.ok) return toFallback(`HTTP ${res.status} (${config.model}): ${await errorMessage(res)}`);

    const body = (await res.json()) as GeminiResponse;
    if (body.promptFeedback?.blockReason) return toFallback(`prompt blocked: ${body.promptFeedback.blockReason}`);
    const candidate = body.candidates?.[0];
    if (candidate?.finishReason !== "STOP") return toFallback(`finishReason ${candidate?.finishReason ?? "missing"}`);

    const text = (candidate.content?.parts ?? [])
      .filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return toFallback("output is not valid JSON");
    }
    const parsed = opts.validate.safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return toFallback(`validation: ${issue?.path.join(".") || "(root)"}: ${issue?.message}`);
    }
    console.info(`[ai:${opts.label}] ai in ${Date.now() - started} ms (${config.model})`);
    return { source: "ai", data: parsed.data };
  } catch (err) {
    if (deadline.aborted) return toFallback(`timeout after ${AI_TIMEOUT_MS} ms`);
    return toFallback(`request failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

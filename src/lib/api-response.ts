import type { z } from "zod";
import type { ApiFailure, ApiSuccess } from "@/lib/types";

/** Error codes from docs/API_CONTRACT.md ("Shared error codes"). */
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CAMPAIGN_NOT_ACTIVE"
  | "INVALID_ANSWERS"
  | "INVALID_PIN"
  | "TOO_MANY_PIN_ATTEMPTS"
  | "INTERNAL_ERROR";

const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(data: T, status = 200): Response {
  const body: ApiSuccess<T> = { data, error: null };
  return Response.json(body, { status, headers: NO_STORE });
}

/** With retryAfterSeconds (429 only): also sets error.retryAfterSeconds and the Retry-After header. */
export function fail(
  code: ApiErrorCode,
  message: string,
  status: number,
  options: { retryAfterSeconds?: number } = {},
): Response {
  const { retryAfterSeconds } = options;
  if (retryAfterSeconds === undefined) {
    const body: ApiFailure = { data: null, error: { code, message } };
    return Response.json(body, { status, headers: NO_STORE });
  }
  const body: ApiFailure = { data: null, error: { code, message, retryAfterSeconds } };
  return Response.json(body, { status, headers: { ...NO_STORE, "Retry-After": String(retryAfterSeconds) } });
}

/** Parses and validates a JSON body. On failure returns a ready 400 VALIDATION_ERROR response. */
export async function readJson<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: fail("VALIDATION_ERROR", "Body must be JSON", 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
    return { ok: false, response: fail("VALIDATION_ERROR", `${where}${issue?.message ?? "Invalid body"}`, 400) };
  }
  return { ok: true, data: parsed.data };
}

import type { ApiFailure, ApiSuccess } from "@/lib/types";

/** Error codes from docs/API_CONTRACT.md ("Shared error codes"). */
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CAMPAIGN_NOT_ACTIVE"
  | "INVALID_ANSWERS"
  | "INVALID_PIN"
  | "INTERNAL_ERROR";

const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(data: T, status = 200): Response {
  const body: ApiSuccess<T> = { data, error: null };
  return Response.json(body, { status, headers: NO_STORE });
}

export function fail(code: ApiErrorCode, message: string, status: number): Response {
  const body: ApiFailure = { data: null, error: { code, message } };
  return Response.json(body, { status, headers: NO_STORE });
}

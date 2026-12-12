const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/;

/**
 * Public base URL for join links and QR codes: NEXT_PUBLIC_APP_URL, else the request's origin.
 * Safety net: a localhost value left in the Vercel env is ignored when the request is not local,
 * so a QR code never points a phone at localhost.
 */
export function appUrl(request: Request): string {
  const origin = new URL(request.url).origin;
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (fromEnv && !(LOCAL.test(fromEnv) && !LOCAL.test(origin))) return fromEnv;
  return origin;
}

import "server-only";
import { createHash, createHmac } from "node:crypto";

/** Minimum length of REWARD_TOKEN_SECRET (`openssl rand -base64 32` gives 44). */
const MIN_SECRET_LENGTH = 32;

function rewardTokenSecret(): string {
  const secret = process.env.REWARD_TOKEN_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`REWARD_TOKEN_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters`);
  }
  return secret;
}

/**
 * Raw reward token, recomputable from the reward id (see docs/API_CONTRACT.md):
 * token = base64url(HMAC-SHA256(REWARD_TOKEN_SECRET, rewardId)).
 * Never stored; the database keeps only sha256hex(token).
 */
export function rewardToken(rewardId: string): string {
  return createHmac("sha256", rewardTokenSecret())
    .update(rewardId.toLowerCase())
    .digest("base64url");
}

/** Lowercase hex SHA-256, used for rewards.token_hash. */
export function sha256hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/** True when REWARD_TOKEN_SECRET is usable. Never returns the value. */
export function hasRewardTokenSecret(): boolean {
  const secret = process.env.REWARD_TOKEN_SECRET;
  return !!secret && secret.length >= MIN_SECRET_LENGTH;
}

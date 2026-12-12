# STAGEPLAY — MVP API Contract

This document is the shared API contract. Implement these routes using Next.js App Router Route Handlers. JSON request/response fields use camelCase. Database columns use snake_case.

> Changed on 12 Dec after feedback (see `docs/CHANGES-12dec.md`): idempotent join and submit, recomputable reward token, reward stock, age-restricted rewards, leaderboard tie-break, AI from a fact sheet, AI sponsor report, organizer options.

## Standard response format

Success:

```json
{ "data": {}, "error": null }
```

Failure:

```json
{ "data": null, "error": { "code": "SOME_CODE", "message": "Human-readable explanation" } }
```

Use appropriate HTTP status codes. Do not expose SQL errors, secrets, correct answers, token hashes, or service-role credentials.

## Reward token (read this first)

The raw token is never random and never stored. The server generates the reward id itself, then:

```ts
token     = base64url(HMAC_SHA256(REWARD_TOKEN_SECRET, rewardId))
tokenHash = sha256hex(token)          // stored in rewards.token_hash
```

So the server can recompute the raw token from `rewards.id` at any time (idempotent submit), while the database alone never exposes it. `REWARD_TOKEN_SECRET` is server-only.

## 0. Organizer options

`GET /api/organizer/options`

Response `data`:

```json
{
  "events": [{ "id": "uuid", "name": "Beach, Please! 2027" }],
  "sponsors": [{ "id": "uuid", "name": "Example Brand" }],
  "campaigns": [{ "id": "uuid", "name": "SIMULARE - ...", "status": "active", "isSimulation": true }]
}
```

Events and sponsors come from the seed; there is no UI to create them. `isSimulation` is true when the campaign name starts with `SIMULARE`.

## 1. Generate a campaign draft (AI)

`POST /api/ai/campaign-draft`

Request:

```json
{
  "eventName": "Beach, Please! 2027",
  "artistName": "Example Artist",
  "sponsorName": "Example Brand",
  "objective": "Bring attendees to the sponsor booth",
  "rewardTitle": "Branded merchandise",
  "factSheet": "Verified facts about the artist, written by a human (docs/facts/<artist>.md)."
}
```

Response `data`:

```json
{
  "source": "ai",
  "name": "The Ultimate Fan Challenge",
  "description": "A short quiz for festival fans.",
  "instructions": "Answer five questions to earn points.",
  "rewardTitle": "Branded merchandise",
  "rewardScoreThreshold": 30,
  "stageHeadline": "Scan, play, win at the Example Brand booth",
  "questions": [
    {
      "position": 1,
      "prompt": "Example question?",
      "options": ["A", "B", "C", "D"],
      "correctOptionIndex": 1,
      "points": 10
    }
  ]
}
```

Rules:
- The AI builds the whole activation from the brief: name, texts, five questions, reward threshold, stage headline.
- Questions may use ONLY facts from `factSheet`. The prompt says so explicitly. If `factSheet` is empty, questions are about the sponsor/brand and the festival, never about artist facts.
- Timeout 10 s, output validated with zod. Any error or timeout returns the fallback draft with `"source": "fallback"`. Activation never depends on the AI.
- The organizer reviews and edits every question before creating the campaign.

Implementation notes (A7):
- Always HTTP 200 with this exact shape, whether `source` is `"ai"` or `"fallback"`; only a malformed body (not JSON, a field of the wrong type) is a 400 `VALIDATION_ERROR`. Every request field is optional and defaults to `""`.
- Strict validation of the AI output: exactly 5 questions, exactly 4 distinct options each, `correctOptionIndex` 0-3, threshold a multiple of 10 between 10 and 50. Anything else returns the fallback. Questions are renumbered 1-5 and worth 10 points each.
- `rewardTitle` is always the organizer's own text from the brief (the fallback text only when the brief's is empty).
- The fallback uses the sponsor, event and reward names from the brief; its five questions are generic music questions, marked provisional.
- `factSheet` is cut to about 6000 characters before it reaches the model.
- Provider: Gemini (`AI_API_KEY`, `AI_MODEL`; without `AI_MODEL` the default is `gemini-3.5-flash-lite`). The route runs with `maxDuration = 30`; the AI call itself is capped at 10 s.

## 2. Create a campaign

`POST /api/campaigns`

Request:

```json
{
  "eventId": "uuid",
  "sponsorId": "uuid",
  "campaign": {
    "name": "The Ultimate Fan Challenge",
    "description": "A short quiz for festival fans.",
    "objective": "Bring attendees to the sponsor booth",
    "instructions": "Answer five questions to earn points.",
    "rewardTitle": "Branded merchandise",
    "rewardDescription": "Claim it at the sponsor booth.",
    "rewardScoreThreshold": 30,
    "rewardStock": 50,
    "rewardAgeRestricted": false,
    "activationPriceEur": 2500,
    "questions": [
      {
        "position": 1,
        "prompt": "Example question?",
        "options": ["A", "B", "C", "D"],
        "correctOptionIndex": 1,
        "points": 10
      }
    ]
  }
}
```

`eventId` and `sponsorId` come from `GET /api/organizer/options`. `rewardStock: null` means unlimited. `rewardExpiresAt` is not set from the UI; the seed sets a fixed date.

Response `data`:

```json
{ "campaignId": "uuid", "status": "draft", "joinUrl": "https://example.vercel.app/c/uuid" }
```

A new campaign is always `draft`. Validate that each question has at least two options and that `correctOptionIndex` points to an existing option.

Implemented as: HTTP `201`. Also `400 VALIDATION_ERROR` when `rewardScoreThreshold` is above the maximum score, when the name starts with `SIMULARE` (reserved for the seed), or for an unknown `eventId` / `sponsorId`. Question positions are renumbered 1..n in order. `joinUrl` uses `NEXT_PUBLIC_APP_URL`, or the request's own origin if that variable is missing or still `localhost` on a deployed site.

## 3. Read public campaign information

`GET /api/campaigns/:campaignId/public`

Response `data`:

```json
{
  "campaign": {
    "id": "uuid",
    "name": "The Ultimate Fan Challenge",
    "description": "A short quiz for festival fans.",
    "instructions": "Answer five questions to earn points.",
    "status": "active",
    "sponsorName": "Example Brand",
    "sponsorLogoUrl": null,
    "rewardTitle": "Branded merchandise",
    "rewardsLeft": 37
  }
}
```

`rewardsLeft` is `null` when stock is unlimited. This endpoint does **not** record a visit. Do not include correct answers or internal reward data.

## 3b. Record a fan visit

`POST /api/campaigns/:campaignId/visit`

Request:

```json
{ "anonymousSessionId": "device-id-from-localStorage" }
```

Response `data`:

```json
{ "recorded": true }
```

`anonymousSessionId` is required: the phone generates it once with `crypto.randomUUID()` and keeps it in `localStorage`. One visit per device per campaign (`insert ... on conflict do nothing`); a reload returns `{ "recorded": false }`. A campaign that is not `active` also returns `{ "recorded": false }` (HTTP 200), so opening a draft or the SIMULARE link changes no numbers. Called only by the fan landing page.

## 4. Activate a campaign

`POST /api/campaigns/:campaignId/activate`

No body. Response `data`:

```json
{ "campaignId": "uuid", "status": "active", "joinUrl": "https://example.vercel.app/c/uuid" }
```

Only a `draft` campaign can be activated. An already `active` campaign returns the same `200` response (a double click is harmless); `paused` or `completed` returns `409 VALIDATION_ERROR`.

## 5. Join a campaign (idempotent)

`POST /api/campaigns/:campaignId/join`

Request:

```json
{ "anonymousSessionId": "device-id-from-localStorage" }
```

Response `data`:

```json
{
  "anonymousSessionId": "device-id-from-localStorage",
  "participantId": "uuid",
  "playerLabel": "Neon Fox 42",
  "sessionId": "uuid",
  "team": "left",
  "questions": [
    { "id": "uuid", "position": 1, "prompt": "Example question?", "options": ["A", "B", "C", "D"], "points": 10 }
  ],
  "result": null
}
```

- `anonymousSessionId` is required (the device id). Upsert the participant by it; generate `display_name` on first join.
- Same device + same campaign always gets the SAME session. A lost join response retried never creates a second participant or session.
- `team` is assigned alternately (`left` / `right`) when the session is created. Crowd battle UI is optional.
- If that session is already `completed`, `result` contains exactly what submit returned (section 6), so the phone can show the result and the reward again. Otherwise `result` is `null`.
- Campaign not active: `409 CAMPAIGN_NOT_ACTIVE`. Public questions never contain `correctOptionIndex`.

## 6. Submit quiz answers (idempotent)

`POST /api/sessions/:sessionId/submit`

Request:

```json
{ "answers": [ { "questionId": "uuid", "selectedOptionIndex": 1 } ] }
```

Response `data`:

```json
{
  "sessionId": "uuid",
  "status": "completed",
  "playerLabel": "Neon Fox 42",
  "score": 40,
  "rank": 3,
  "rewardStatus": "issued",
  "reward": {
    "title": "Branded merchandise",
    "token": "raw-token",
    "ageRestricted": false,
    "expiresAt": null
  }
}
```

`rewardStatus` is one of:
- `issued`: `reward` is filled.
- `out_of_stock`: qualified, but the campaign stock is 0. `reward` is `null`; the phone shows "Stoc epuizat".
- `not_qualified`: score below threshold. `reward` is `null`.

Rules:
- The server calculates the score; the client never sends one. Reject unknown question IDs, duplicates and invalid option indexes with `400 INVALID_ANSWERS`.
- First submit: score the answers, mark the session `completed` with `completed_at`, and if qualified generate `rewardId`, compute the token (see top) and call `supabase.rpc("issue_reward", { p_reward_id, p_game_session_id, p_campaign_id, p_participant_id, p_token_hash })`. That function decrements stock and inserts the reward in one transaction.
- **Any later submit on a completed session returns the SAME response with HTTP 200** (answers in the body are ignored): load the saved score, recompute `rank`, and if a reward exists recompute its token from `rewards.id`. Never `409`. This is what makes the offline retry safe: if the first response was lost, the retry still gets the token.
- `rank` is the session's position with the leaderboard order (section 7).
- A session that is still `in_progress` when its campaign is no longer `active` gets `409 CAMPAIGN_NOT_ACTIVE`. **Fan client: retry only on a network error or a 5xx; any 4xx is final** (otherwise the offline retry loops forever).

## 7. Get the leaderboard

`GET /api/campaigns/:campaignId/leaderboard`

Response `data`:

```json
{
  "totalParticipants": 42,
  "entries": [
    { "rank": 1, "playerLabel": "Neon Fox 42", "score": 50 },
    { "rank": 2, "playerLabel": "Lucky Panda 07", "score": 50 }
  ],
  "teams": [
    { "team": "left", "totalScore": 820, "players": 21 },
    { "team": "right", "totalScore": 790, "players": 21 }
  ]
}
```

Top 10 completed sessions, ordered by: `score desc`, then duration `completed_at - started_at` asc (measured on the server), then `completed_at` asc. Never expose participant or session IDs.

## 8. Redeem a reward

`POST /api/rewards/redeem`

Request:

```json
{ "token": "raw-token", "pin": "booth-pin" }
```

Response `data`:

```json
{
  "status": "redeemed",
  "message": "Premiu validat. Poti inmana premiul.",
  "rewardTitle": "Branded merchandise",
  "ageRestricted": true,
  "sponsorName": "Sponsor Demo"
}
```

- Statuses: `redeemed`, `already_redeemed`, `expired`, `invalid`. **All four are HTTP 200 with `data.status`.** `rewardTitle`, `ageRestricted` and `sponsorName` are `null` for `invalid`.
- When `ageRestricted` is true the booth shows a big "VERIFICA ACTUL" banner on the result screen.
- `sponsorName` is the sponsor of the campaign the reward belongs to. The booth shows it on every result screen, so staff notice a reward from another sponsor's stand. It is shown after the fact: a `redeemed` answer means the reward is already used.
- **Order of checks: PIN first, then the token.** The token is not looked at until the PIN is right, so a wrong PIN gets `401 INVALID_PIN` whatever the token is (missing, empty, unknown or real), and a right PIN with a token that matches nothing gets `200` with `status: "invalid"`. To check a PIN alone (the booth's PIN screen), send it with a token that cannot exist, for example `{ "token": "verificare-pin", "pin": "..." }`: `200 invalid` means the PIN is right. No reward is touched (a right PIN only clears this client's wrong-PIN count).
- **Wrong-PIN limit, per client (IP):** 10 wrong PINs within 15 minutes lock that client for 5 minutes (the 10th wrong PIN already gets the 429). Every booth phone on one hotspot shares one IP, so one count. While locked, every request gets `429 TOO_MANY_PIN_ATTEMPTS`, even with the right PIN, with `error.retryAfterSeconds` and a `Retry-After` header. A right PIN resets the count. The `INVALID_PIN` message says how many tries are left ("PIN gresit. Mai ai 3 incercari.", "... Mai ai o incercare."). The count is kept in the database (`booth_pin_attempt()`), so it holds across Vercel instances; if that call fails (function missing, database error), the same rules run in memory per server instance.
- Errors: wrong PIN `401 INVALID_PIN`; locked client `429 TOO_MANY_PIN_ATTEMPTS`; malformed body (not JSON, no `pin` string, or, after a right PIN, a missing, empty or over-200-character `token`) `400 VALIDATION_ERROR`.
- PIN: `BOOTH_PIN` has at least 6 characters; compare with `crypto.timingSafeEqual` (equal-length buffers).
- Hash the token on the server and call `supabase.rpc("redeem_reward", { p_token_hash: tokenHash, p_redeemed_by: "booth" })`; then read the reward's campaign for `rewardTitle` / `ageRestricted` / `sponsorName`.
- To unlock a client by hand (demo day): `delete from public.booth_pin_failures;` in the Supabase SQL editor.

## 9. Get campaign analytics

`GET /api/campaigns/:campaignId/stats`

Response `data`:

```json
{
  "campaignVisits": 100,
  "uniqueParticipants": 72,
  "completedActivities": 60,
  "rewardsUnlocked": 35,
  "verifiedRedemptions": 20,
  "averageScore": 32,
  "redemptionRate": 0.5714,
  "rewardsOutOfStock": 4,
  "rewardStockRemaining": 0,
  "activationPriceEur": 2500,
  "costPerVerifiedRedemptionEur": 125,
  "isSimulation": false
}
```

Definitions:
- `campaignVisits`: unique devices that opened the landing page.
- `uniqueParticipants`: distinct participants with a game session for this campaign.
- `completedActivities`: completed game sessions.
- `rewardsUnlocked`: every reward row (issued, redeemed, or expired after a late scan).
- `verifiedRedemptions`: rows in `redemptions`.
- `averageScore`: over completed sessions, 1 decimal; `0` when none.
- `redemptionRate`: verified redemptions / rewards unlocked, 4 decimals; `0` when none.
- `rewardsOutOfStock`: completed sessions that qualified but got `out_of_stock` (score >= threshold and no reward row).
- `rewardStockRemaining`: `null` when unlimited.
- `costPerVerifiedRedemptionEur`: `activationPriceEur / verifiedRedemptions`, rounded to 2 decimals (2500 / 1000 = `2.5`, as in the pitch); `null` if either is missing or zero.

The UI shows these as a funnel: visits → participants → completed → rewards → verified, with the % between each step. Never merge them into one "engagement" number. Do not label redemptions as purchases or sales.

## 10. AI sponsor report

`POST /api/campaigns/:campaignId/report`

No body. Response `data`:

```json
{
  "source": "ai",
  "summary": "Short report for the sponsor's brand manager.",
  "highlights": ["...", "..."],
  "recommendations": ["...", "..."]
}
```

The server loads the stats from section 9 and sends ONLY those numbers (plus campaign name, sponsor, objective) to the AI. The prompt forbids any number that is not in the input. Timeout 10 s, zod validation, and a template fallback built from the same numbers (`"source": "fallback"`). The report must say that a validation proves a reward was claimed, not a purchase.

Implementation notes (A8):
- HTTP 200 with this exact shape for `"ai"` and `"fallback"`; 404 `NOT_FOUND` for an unknown or malformed id, 500 `INTERNAL_ERROR` only if the stats cannot be loaded. Works for any campaign status (SIMULARE is `completed`).
- The stats come from the same code as section 9, so they are the same numbers.
- Automatic number check: every number in the AI text must be a section 9 value, written as in the JSON (`2.5`) or with a decimal comma (`2,5`). Percentages in any form (`%`, "40 procent", "la suta"), sums, thousands separators and numbers in words, Romanian (compounds included) or English, fail the check (only "zero" is allowed, when a value is 0), and so does any number outside a verbatim quote of the campaign name, sponsor or objective. A failed check returns the fallback. Sentences or points about sales, purchases or revenue (vanzari, cumparari, incasari, venituri, profit, ROI) are dropped; if that leaves a list under its minimum, it is topped up with points of the template report.
- The server always ends `summary` with the fixed sentence "O validare la stand dovedeste ca premiul a fost ridicat, nu ca s-a facut o vanzare." When `isSimulation` is true, it adds "Cifrele provin dintr-o simulare, nu dintr-un eveniment real." before it.
- `highlights`: 2-4 items, `recommendations`: 2-3 items. The route runs with `maxDuration = 30`; the AI call is capped at 10 s, with up to two retries on a 429/5xx answer, each only while at least 4 s are left (shared with A7).
- For the analytics page (B): the report can take about 12 s (stats + AI). Call it once, on a button click, not on the stats poll, and do not abort the request before 15 s. Each call can make up to 3 Gemini requests.

## 11. Health check (ops only, no screen uses it)

`GET /api/health` → `data` (`HealthResult`): { database: "ok" | "error", tables: { events: 3, ... }, redeemRewardProbe: "invalid", env: { supabase, rewardTokenSecret, boothPin, aiKey } }` (env as booleans, never values). 200 when every table and the `redeem_reward` probe answer, 503 otherwise, 500 `INTERNAL_ERROR` when the database is not configured. Used by A after each deploy and on demo morning.

## Shared error codes

`VALIDATION_ERROR`, `NOT_FOUND`, `CAMPAIGN_NOT_ACTIVE`, `INVALID_ANSWERS`, `INVALID_PIN`, `TOO_MANY_PIN_ATTEMPTS` (429, with `error.retryAfterSeconds`), `INTERNAL_ERROR`.

Redemption outcomes and reward statuses are not error codes.

## Fan client storage

The fan client keeps in `localStorage`:
- `deviceId` (sent as `anonymousSessionId` on visit and join), created once with `crypto.randomUUID()`;
- the join result (questions) keyed by `sessionId`;
- the pending answers, until submit gets a response;
- the submit result (with the reward token) keyed by `sessionId`, saved the moment it arrives.

The whole fan flow is ONE route, `/c/:campaignId`, run as a client state machine (landing → quiz → sending → result). No navigation after join, so a reload always lands on the same page and resumes from `localStorage`.

If submit fails because of the network, keep the answers, show "Salvat, trimitem cand ai semnal", and retry the same request every few seconds and on the `online` event. Because submit is idempotent, a retry after a lost response returns the same result and the same token. Tell the judges to scan with the phone camera, not from Instagram/WhatsApp: in-app browsers have a separate `localStorage`.

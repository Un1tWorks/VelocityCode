# STAGEPLAY — MVP API Contract

This document is the shared API contract for all six agents. Implement these routes using Next.js App Router Route Handlers. JSON request/response fields use camelCase. Database columns use snake_case.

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

## 1. Generate a campaign draft

`POST /api/ai/campaign-draft`

Request:

```json
{
  "eventName": "Summer Festival",
  "artistName": "Example Artist",
  "sponsorName": "Example Brand",
  "objective": "Bring attendees to the sponsor booth",
  "rewardTitle": "Branded merchandise"
}
```

Response `data`:

```json
{
  "name": "The Ultimate Fan Challenge",
  "description": "A short quiz for festival fans.",
  "instructions": "Answer five questions to earn points.",
  "rewardTitle": "Branded merchandise",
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

Return exactly five questions for the MVP. Validate the generated result before returning it. If the AI provider is unavailable or not configured, return a valid fallback draft in the same shape.

## 2. Create a campaign

`POST /api/campaigns`

Request:

```json
{
  "event": {
    "name": "Summer Festival",
    "location": "Bucharest",
    "startsAt": null,
    "endsAt": null
  },
  "sponsor": {
    "name": "Example Brand",
    "logoUrl": null,
    "brandInformation": ""
  },
  "campaign": {
    "name": "The Ultimate Fan Challenge",
    "description": "A short quiz for festival fans.",
    "objective": "Bring attendees to the sponsor booth",
    "instructions": "Answer five questions to earn points.",
    "rewardTitle": "Branded merchandise",
    "rewardDescription": "Claim it at the sponsor booth.",
    "rewardScoreThreshold": 30,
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

Response `data`:

```json
{
  "campaignId": "uuid",
  "status": "draft",
  "joinUrl": "https://example.vercel.app/c/uuid"
}
```

Create the event, sponsor, campaign, and questions. A newly created campaign is always `draft`. Validate that each question has at least two options and that `correctOptionIndex` points to an existing option.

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
    "rewardTitle": "Branded merchandise"
  }
}
```

This endpoint does **not** record a visit: the stage display and organizer pages poll it. Do not include correct answers or internal reward data in the response.

## 3b. Record a fan visit

`POST /api/campaigns/:campaignId/visit`

Request:

```json
{ "anonymousSessionId": "optional-opaque-id-if-the-device-already-has-one" }
```

Response `data`:

```json
{ "recorded": true }
```

Inserts one `campaign_visits` row. Called only by the fan landing page (`/c/:campaignId`), once per page load. Never called by the stage display, organizer or analytics pages.

## 4. Activate a campaign

`POST /api/campaigns/:campaignId/activate`

No request body is required.

Response `data`:

```json
{
  "campaignId": "uuid",
  "status": "active",
  "joinUrl": "https://example.vercel.app/c/uuid"
}
```

Only a `draft` campaign can be activated. The join URL is `/c/:campaignId` on `NEXT_PUBLIC_APP_URL`.

## 5. Join a campaign as a guest

`POST /api/campaigns/:campaignId/join`

Request:

```json
{ "anonymousSessionId": "optional-client-generated-opaque-id" }
```

Response `data`:

```json
{
  "anonymousSessionId": "opaque-id-to-reuse-on-this-device",
  "participantId": "uuid",
  "playerLabel": "Neon Fox 42",
  "sessionId": "uuid",
  "questions": [
    {
      "id": "uuid",
      "position": 1,
      "prompt": "Example question?",
      "options": ["A", "B", "C", "D"],
      "points": 10
    }
  ]
}
```

Create an anonymous session ID if none is supplied. Upsert/reuse the participant by `anonymous_session_id`, then create or reuse that participant's session for the campaign. If the participant has no `display_name`, generate one on the server (adjective + animal + two digits, e.g. "Neon Fox 42"), save it, and return it as `playerLabel`. Fans never type their own name. Reject campaigns that are not active with `409 CAMPAIGN_NOT_ACTIVE`. Public questions must not contain `correctOptionIndex`.

## 6. Submit quiz answers

`POST /api/sessions/:sessionId/submit`

Request:

```json
{
  "answers": [
    { "questionId": "uuid", "selectedOptionIndex": 1 }
  ]
}
```

Response `data` when the participant qualifies for a reward:

```json
{
  "sessionId": "uuid",
  "status": "completed",
  "score": 40,
  "reward": {
    "unlocked": true,
    "title": "Branded merchandise",
    "token": "raw-one-time-token"
  }
}
```

When the participant does not qualify, return `"reward": null`.

The server loads the session's campaign questions and calculates the score. Ignore/reject unknown question IDs, duplicate answers, and invalid option indexes. The client must never submit a score. A completed session cannot be submitted again; return `409 SESSION_ALREADY_COMPLETED`. If a reward is issued, store only the SHA-256 hash of the raw token in `rewards.token_hash`; return the raw token only in this response.

## 7. Get the leaderboard

`GET /api/campaigns/:campaignId/leaderboard`

Response `data`:

```json
{
  "totalParticipants": 42,
  "entries": [
    { "rank": 1, "playerLabel": "Neon Fox 42", "score": 50 },
    { "rank": 2, "playerLabel": "Lucky Panda 07", "score": 40 }
  ]
}
```

Return the top 10 completed sessions, ordered by score descending and completion time ascending. `playerLabel` is the participant's `display_name`; do not expose participant or session IDs.

## 8. Redeem a reward

`POST /api/rewards/redeem`

Request:

```json
{
  "token": "raw-one-time-token",
  "pin": "booth-pin"
}
```

Response `data` on first successful redemption:

```json
{
  "status": "redeemed",
  "message": "Reward successfully redeemed."
}
```

Possible business statuses are `redeemed`, `already_redeemed`, `expired`, and `invalid`. **All four are returned as HTTP 200 with `data.status`**, for example a second scan of the same token returns:

```json
{ "data": { "status": "already_redeemed", "message": "This reward has already been redeemed." }, "error": null }
```

The booth UI shows a distinct screen for each status. Only these are error responses: a wrong PIN (`401 INVALID_PIN`) and a malformed body (`400 VALIDATION_ERROR`).

Validate `pin` against the server-only `BOOTH_PIN` before calling the database function. Hash the raw token on the server (SHA-256) and call the function with its exact parameter names:

```ts
supabase.rpc("redeem_reward", { p_token_hash: tokenHash, p_redeemed_by: "booth" })
```

The database function is responsible for the atomic one-time update.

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
  "redemptionRate": 0.5714
}
```

Definitions:

- `campaignVisits`: count of rows in `campaign_visits`.
- `uniqueParticipants`: distinct participants with a game session for this campaign.
- `completedActivities`: completed game sessions.
- `rewardsUnlocked`: issued plus redeemed rewards for this campaign.
- `verifiedRedemptions`: rows in `redemptions` for this campaign.
- `averageScore`: average score across completed sessions; return `0` when there are none.
- `redemptionRate`: verified redemptions divided by rewards unlocked; return `0` when there are none.

Do not label redemptions as purchases or sales.

## Shared error codes

Use these codes where applicable: `VALIDATION_ERROR`, `NOT_FOUND`, `CAMPAIGN_NOT_ACTIVE`, `SESSION_ALREADY_COMPLETED`, `INVALID_ANSWERS`, `INVALID_PIN`, and `INTERNAL_ERROR`.

Redemption outcomes are not error codes; see section 8.

## Fan client storage

The fan client keeps two values in `localStorage`: the `anonymousSessionId` (reused on every join) and the raw reward token, keyed by `sessionId`, saved as soon as the submit response arrives. After a reload the result screen reads the token from there; the server cannot return it again.

If `POST /api/sessions/:sessionId/submit` fails because of the network (no response, timeout), the client also stores the pending answers in `localStorage` and retries the same request until it gets a response. A retry after a submit that actually succeeded gets `409 SESSION_ALREADY_COMPLETED`; treat it as "answers already received" (show the saved result if the client has one), not as an error. Known limitation: if that first successful response was lost, its reward token is lost too.

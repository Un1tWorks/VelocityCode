# STAGEPLAY — Coding Instructions

## 1. Objective

Build a working STAGEPLAY MVP for HACKSTAGE 2026. STAGEPLAY connects a sponsor campaign to a fan activity, a live leaderboard, a reward, a one-time booth redemption, and basic campaign reporting.

The demo's complete path is:

**Organizer creates a campaign → fan joins from a QR/link → fan completes one quiz → leaderboard updates → eligible fan receives a reward → booth staff redeem it once → analytics show the result.**

Build this path before adding anything else. This file is the coding brief; commercial strategy and future product ideas belong in `PITCH.md` and are intentionally not implementation requirements.

## 2. Repository starting point

The Git repository is already created, but the application itself is not. Start the application from a clean slate in this repository. Do not spend the first session searching for existing application routes, components, migrations, or business logic that have not been written.

Keep the existing project notes and `.gitignore`. Initialize the application in the repository root. If the scaffolding tool refuses to run in a non-empty directory, scaffold in a temporary directory and merge the generated app/config files without overwriting `CLAUDE.md`, `README.md`, or `.gitignore`.

## 3. Fixed technology stack

These choices are mandatory for the hackathon MVP. Do not introduce alternative frameworks or hosting platforms without Luci's approval.

- **Web framework:** Next.js App Router.
- **Language:** TypeScript.
- **Database and backend services:** Supabase (PostgreSQL; Supabase client from server-side code).
- **Hosting:** Vercel.
- **Styling:** Tailwind CSS.
- **API:** Next.js Route Handlers under `src/app/api/**`.
- **Live leaderboard:** start with polling; use Supabase Realtime only if the basic flow is already reliable.
- **AI:** optional server-side LLM API for campaign drafts. The demo must still work with fallback content when the API key is missing or the provider fails.

Do not add a separate backend service, another database, native mobile apps, or a complex state-management framework for this MVP.

## 4. MVP scope

### Must work

1. Organizer creates one campaign with an event, sponsor, five quiz questions, and a reward condition.
2. Organizer activates the campaign and gets a join URL/QR code.
3. Fan joins as a guest in a mobile browser; no account or app installation is required.
4. Fan completes one multiple-choice quiz.
5. The server calculates the score and records the result.
6. The leaderboard and basic counts update.
7. A fan who meets the score threshold receives a unique reward QR/token.
8. Booth staff enter a simple PIN and scan or paste the reward token.
9. The backend accepts the first valid redemption and rejects a second attempt.
10. Analytics show visits, participants, completions, rewards, and verified redemptions.

### Explicitly out of scope

No role-based enterprise access control, multi-tenant permissions, complex account system, payments, POS integrations, purchase attribution, CRM, social features, chat, AR/3D, native apps, multiple game types, or elaborate automated test suites. Do not build these during the 24-hour MVP.

For the booth, use one `BOOTH_PIN` environment variable or an unguessable demo link. Do not implement a roles/permissions matrix. Organizer access can remain a clearly labelled hackathon demo surface; never describe it as production-grade security.

## 5. Source of truth and shared contracts

The following files define the cross-agent contracts. Read them before implementing a feature:

- `docs/API_CONTRACT.md` — route names, request bodies, response bodies, and expected errors.
- `src/lib/types.ts` — shared TypeScript types used by every feature.
- `supabase/migrations/0001_init.sql` — database schema, constraints, indexes, RLS settings, and atomic redemption function.
- `supabase/migrations/0002_display_name.sql` — adds the participant display name.

**Do not independently invent table names, field names, API routes, or response shapes.** If a contract needs to change, propose the change to Agent 1 (Integrator). Agent 1 updates the shared files and informs every agent before implementation continues.

The SQL migration uses snake_case database columns. API payloads and shared application DTOs use camelCase unless a type explicitly represents a database row.

## 6. Repository structure

Create and maintain this structure. Agents may add files inside their owned feature folders, but must not move or rename shared paths without approval.

```text
CLAUDE.md
PITCH.md
README.md
docs/
  API_CONTRACT.md
src/
  app/
    api/                         # Agent 1 only
    (organizer)/organizer/       # Agent 2: organizer dashboard and campaign creation
    c/[campaignId]/               # Agent 3: QR entry / campaign landing
    play/[sessionId]/             # Agent 4: quiz and result
    stage/[campaignId]/           # Agent 5: stage display
    redeem/                       # Agent 6: booth redemption
    analytics/[campaignId]/      # Agent 2: campaign reporting
  components/ui/                 # Agent 1 only: shared primitives
  features/
    organizer/                   # Agent 2
    analytics/                   # Agent 2
    fan/                         # Agent 3
    game/                        # Agent 4
    stage/                       # Agent 5
    redemption/                  # Agent 6
  app/manifest.ts                # Agent 1: PWA manifest
  lib/                           # Agent 1 only: types, clients, shared utilities, fallback campaign
public/
  sw.js                          # Agent 1: service worker
supabase/
  migrations/                    # Agent 1 only (0001_init.sql, 0002_display_name.sql)
scripts/
  seed.ts                        # Agent 1: resets the DB and creates the demo campaign
.claude/
  agents/stageplay-reviewer.md   # review subagent, run by Agent 1 before merging
AGENTS.md                        # points Cursor / Codex / Gemini to this file
docs/
  API_CONTRACT.md                # Agent 1 only
  DEMO.md                        # pitch team: demo script, backup plan, hand-in checklist
.env.example
```

Keep page files thin. Put domain-specific components and UI logic in the owning `src/features/<area>/` folder. Use the API contract for all cross-feature data access.

## 7. Six-agent ownership map

There are six implementation agents. Each agent owns the listed paths and is responsible for making that slice work against the shared API. Do not edit another agent's owned files.

| Owner | Responsibility | Exclusive paths |
|---|---|---|
| **Agent 1 — Integrator / Backend** | Initialize Next.js, connect Supabase, own schema and API, shared types, environment setup, integration, and final build. | `src/app/api/**`, `src/lib/**`, `src/components/ui/**`, `supabase/**`, `docs/**`, root config files, `.env.example` |
| **Agent 2 — Organizer / Analytics** | Campaign creation/editing, event and sponsor inputs, AI draft review, activation and QR display in the organizer flow, and the campaign metrics screen. | `src/app/(organizer)/organizer/**`, `src/features/organizer/**`, `src/app/analytics/[campaignId]/**`, `src/features/analytics/**` |
| **Agent 3 — Fan entry** | QR landing page, campaign details, guest entry and join/session-start UI. | `src/app/c/[campaignId]/**`, `src/features/fan/**` |
| **Agent 4 — Quiz / Game** | Mobile quiz UI, answer selection, submission state, score/result screen, and reward presentation using the shared API. | `src/app/play/[sessionId]/**`, `src/features/game/**` |
| **Agent 5 — Stage display** | Large-screen campaign view, QR presentation, leaderboard and participant count display. | `src/app/stage/[campaignId]/**`, `src/features/stage/**` |
| **Agent 6 — Redemption** | Booth PIN and token entry/scanning UI and redemption result states. | `src/app/redeem/**`, `src/features/redemption/**` |

### Who runs which agent

An "agent" is a Claude Code session, not a person. Two developers run all six:

- **Person A (backend + sponsor side):** Agent 1, Agent 2.
- **Person B (everything the audience sees):** Agent 3, Agent 4, Agent 5, Agent 6.

Every session starts with a message naming its agent, for example: "You are Agent 4. Work only in your exclusive paths." A session that does not know its agent number must ask before editing files.

Until Agent 1 has the API running, B's agents build against mock data typed with `src/lib/types.ts`, then switch to the real API. Keep mocks inside the agent's own feature folder.

### Shared-file rule

**Only Agent 1 may edit shared files.** This includes `src/lib/types.ts`, `src/app/api/**`, Supabase migrations, shared UI primitives, root layouts/styles, package manifests, build configuration, and `docs/API_CONTRACT.md`. Other agents must request a change from Agent 1 rather than editing these files themselves.

Each agent should work on a separate branch or worktree named for its area. Agent 1 integrates and resolves conflicts. Never have two agents editing the same file at the same time. If the team is using one shared working tree, agents must still respect the same exclusive path ownership.

## 8. Team leadership

**Team captain: Luci.** Luci owns product scope, priority calls, and final decisions when product requirements conflict. Agent 1 is the technical integrator and owns shared technical contracts; this does not replace Luci as team captain.

Escalate only decisions that affect scope, shared contracts, or the end-to-end demo. For small reversible UI decisions, make a sensible choice and keep moving.

## 9. Database and API rules

Use the concrete schema in `supabase/migrations/` (`0001_init.sql`, then `0002_display_name.sql`). The MVP entities are:

- `events`
- `sponsors`
- `campaigns`
- `campaign_visits`
- `participants`
- `game_sessions`
- `game_questions`
- `rewards`
- `redemptions`

The API routes and JSON contracts are defined in `docs/API_CONTRACT.md`. Implement those contracts as written before adding endpoints.

Business-critical rules:

- The backend is the source of truth for campaign status, scores, reward eligibility, and redemption.
- Never accept a score calculated by the browser. The server compares submitted answer choices with the stored correct answers.
- Never send `correctOptionIndex` to the public fan client before answer submission.
- A campaign must be `active` before a fan can join.
- A game session can be completed only once.
- Store only a hash of the reward token in the database. Return the raw token to the participant once, when the reward is issued.
- Redemption must be atomic. Use the SQL `redeem_reward` function; do not implement a read-then-write check in the browser or in separate non-atomic API calls.
- A reward can be redeemed once only. A second attempt must return `already_redeemed`. All four redemption outcomes (`redeemed`, `already_redeemed`, `expired`, `invalid`) come back as HTTP 200 with `data.status`; the booth UI shows a different screen for each. Only a wrong PIN or a malformed request is an error response.
- The fan client saves the raw reward token in `localStorage` (keyed by session ID) the moment it receives it, and shows it from there after a reload. The server cannot return it again.
- Visits are recorded only by `POST /api/campaigns/:campaignId/visit`, called once per load of the fan landing page. The stage display and organizer pages poll `GET .../public` and `GET .../leaderboard`, which never record visits.
- Festival crowds have bad mobile signal. The fan flow uses only two data requests: join (returns all five questions at once) and submit (sends all answers at once). Between them the quiz runs with no network. If submit fails, keep the answers in `localStorage`, show "Saved, sending when you have signal", retry automatically (every few seconds and on the browser `online` event), and never lose them on reload. Keep fan pages light: no large images, video or heavy fonts.
- The app is a PWA, owned by Agent 1 (`src/app/manifest.ts`, `public/sw.js`, the registration in the root layout). Use the built-in Next.js manifest and a small hand-written service worker; no PWA build plugin. Service worker rules: never cache `/api/**`; cache `/_next/static/**` cache-first (file names are hashed, so they never go stale); fan pages network-first with the cached copy as offline fallback, so a new deploy shows as soon as there is signal; a cache name with a version that changes on every deploy; `skipWaiting` + `clients.claim`. Keep the `localStorage` retry for answers: do not replace it with Background Sync, which iPhones do not support. If the service worker ever serves a broken or stale page, ship a `sw.js` that unregisters itself and clears its caches. Add the manifest early; add the service worker only after the golden path works end to end. Test it by loading a fan page once, switching the phone to airplane mode and reloading.
- Each participant gets a server-generated display name (e.g. "Neon Fox 42") on first join. It is returned as `playerLabel` and used on the leaderboard and the fan's result screen. Fans never type a name, so nothing offensive reaches the stage screen.
- Keep Supabase service-role credentials and AI keys on the server. Never expose them through `NEXT_PUBLIC_*` variables or client bundles.
- Collect no unnecessary personal information. Guest participation is the default.
- A visit, a unique participant, a completed quiz, a reward, and a redemption are different metrics. Do not combine them into one number.
- A redemption proves that a reward was claimed; it does not prove a purchase.

## 10. Environment variables

Maintain `.env.example` with names only, never real secret values:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
BOOTH_PIN=
AI_API_KEY=
AI_MODEL=
```

`AI_API_KEY` and `AI_MODEL` are optional for the MVP because fallback campaign content is required. `SUPABASE_SERVICE_ROLE_KEY` and `BOOTH_PIN` must be read only in server-side code.

## 11. Implementation order

### First hour — Agent 1

1. Scaffold the Next.js App Router + TypeScript + Tailwind app in the repository root.
2. Install and configure Supabase, plus every library the other agents need, in one go, because only Agent 1 edits `package.json`: `npm i @supabase/supabase-js qrcode.react html5-qrcode zod`.
3. Add `.env.example` and server/client Supabase helpers.
4. Apply `0001_init.sql`, then `0002_display_name.sql`, to the Supabase project.
5. Confirm `src/lib/types.ts` and `docs/API_CONTRACT.md` match the migrations.
6. Add `src/lib/fallback-campaign.ts` (the prepared demo campaign: five questions, reward, sponsor) and `scripts/seed.ts` with an `npm run seed` script that wipes the demo data and recreates that campaign as `active`. The AI draft route returns the same fallback content when the provider fails.
7. Implement the API skeleton and commit the shared contracts.
8. Deploy to Vercel early, so phones can open the real URL.
9. Tell all agents the contracts are frozen and parallel work can begin.

### Parallel build

- Agent 2 builds the organizer flow and the analytics screen.
- Agent 3 builds QR entry, the visit call and guest join.
- Agent 4 builds the quiz and result flow (display name, reward QR saved in `localStorage`).
- Agent 5 builds the stage display and leaderboard.
- Agent 6 builds redemption.
- Agent 1 completes API/business logic and integrates each slice.

### Final integration

Run the full journey on separate devices. Prioritize a working deployed demo over extra features. Use polling for leaderboard updates unless there is spare time to add Realtime safely. Test on phone data or a hotspot, not the venue Wi-Fi, and present on a hotspot.

Feature freeze about 8 hours before the pitch. After the freeze, only bug fixes, demo data and the backup video.

## 12. Minimum verification

Do not add a large test suite just for coverage. At minimum:

1. Add **one focused redemption test** proving that a valid token succeeds once and the same token is rejected on the second attempt.
2. Manually smoke-test the complete organizer → QR → guest quiz → score → reward → redemption → analytics path.
3. Run the TypeScript check and production build before calling the demo ready.
4. Before each merge into `main`, Agent 1 runs the `stageplay-reviewer` subagent on the diff and fixes every BLOCKING finding.

Do not claim a feature works unless the relevant check has actually passed. Report unfinished items plainly. At hand-in, the README gets a short table of what works and what does not.

## 13. First-session instruction

Do not inspect a nonexistent application architecture or spend time proposing alternative stacks. Start by scaffolding the fixed stack in the existing repository. Agent 1 must first implement and commit the migration, shared types, and API contract. Then the six agents work only in their assigned areas. Keep the scope to one complete quiz campaign and one verified reward redemption.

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
- **API:** Next.js Route Handlers under `src/app/(a-backend)/api/**` (served at `/api/...`).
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

**Do not independently invent table names, field names, API routes, or response shapes.** If a contract needs to change, propose the change to A, who updates the shared files and tells B before implementation continues.

The SQL migration uses snake_case database columns. API payloads and shared application DTOs use camelCase unless a type explicitly represents a database row.

## 6. Repository structure

One Next.js app. The code is split into **two owner folders**, one per developer, using Next.js route groups: a folder name in parentheses does not appear in the URL, so `src/app/(b-frontend)/play/[sessionId]/page.tsx` is still served at `/play/:sessionId`. Components that belong to one owner go in that owner's `_components/` folder (folders starting with `_` are never routes).

```text
CLAUDE.md                        # this file: rules for everyone
AGENTS.md                        # points Cursor / Codex / Gemini to this file
PITCH.md
README.md
.env.example
.claude/
  settings.json                  # shared Claude Code permissions
  agents/stageplay-reviewer.md   # review before merging into main
  skills/task/SKILL.md           # /task: do one item from your TASKS.md end to end
docs/
  API_CONTRACT.md                # shared contract (A edits)
  DEMO.md                        # pitch team: demo script, backup plan, hand-in
src/
  app/
    layout.tsx, globals.css      # A
    manifest.ts                  # A: PWA manifest
    (a-backend)/                 # >>> PERSON A <<<
      CLAUDE.md                  # A's brief (loaded automatically when working here)
      TASKS.md                   # A's checklist
      api/**                     # all Route Handlers (/api/...)
      organizer/**               # /organizer: create campaign, AI draft, activate, QR
      analytics/[campaignId]/    # /analytics/:id: campaign numbers
      _components/
    (b-frontend)/                # >>> PERSON B <<<
      CLAUDE.md                  # B's brief
      TASKS.md                   # B's checklist
      c/[campaignId]/            # /c/:id: landing after the QR scan, visit, join
      play/[sessionId]/          # /play/:id: quiz, result, reward QR
      stage/[campaignId]/        # /stage/:id: big screen, leaderboard
      redeem/                    # /redeem: booth PIN + scanner
      _components/
  components/ui/                 # A: shared buttons, cards, inputs
  lib/                           # A: types.ts, Supabase clients, fallback campaign
public/
  sw.js                          # A: service worker
supabase/migrations/             # A: 0001_init.sql, 0002_display_name.sql
scripts/seed.ts                  # A: npm run seed
```

Keep `page.tsx` files thin; put UI in the owner's `_components/`. All data goes through the API in `docs/API_CONTRACT.md`.

## 7. Who owns what

There are two developers. Each owns one folder and edits only that folder.

| Owner | Owns | Builds |
|---|---|---|
| **A: backend + sponsor side** | `src/app/(a-backend)/**`, `src/lib/**`, `src/components/ui/**`, `supabase/**`, `scripts/**`, `docs/API_CONTRACT.md`, `public/sw.js`, `src/app/manifest.ts`, the root layout and styles, `package.json` and all config files, `.env.example`, `.claude/**` | Supabase, all API routes, AI draft + fallback, seed, deploy, PWA, organizer page, analytics page, merging into `main` |
| **B: everything the audience sees** | `src/app/(b-frontend)/**` | Fan landing + join, quiz + result + reward QR, stage screen, booth redemption page |

Rules:

- **Stay in your folder.** If you need something in the other person's folder or in a shared file (a type, an API field, a library), ask the owner. Shared files have one owner, A, so they never conflict.
- **Several Claude sessions per person are fine**, one per subfolder (for example B runs one session on `play/`, one on `stage/`, one on `redeem/`). Two sessions never edit the same file.
- Each person works on their own branch (`a/...`, `b/...`) and merges small pieces often; A merges into `main`.
- Until A's API runs, B builds against mock data typed with `src/lib/types.ts`, kept inside `(b-frontend)/_components/`, then switches to the real API.

## 8. Team leadership

**Team captain: Luci.** Luci owns product scope, priority calls, and final decisions when product requirements conflict. A owns the shared technical contracts; this does not replace Luci as team captain.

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
- The app is a PWA, owned by A (`src/app/manifest.ts`, `public/sw.js`, the registration in the root layout). Use the built-in Next.js manifest and a small hand-written service worker; no PWA build plugin. Service worker rules: never cache `/api/**`; cache `/_next/static/**` cache-first (file names are hashed, so they never go stale); fan pages network-first with the cached copy as offline fallback, so a new deploy shows as soon as there is signal; a cache name with a version that changes on every deploy; `skipWaiting` + `clients.claim`. Keep the `localStorage` retry for answers: do not replace it with Background Sync, which iPhones do not support. If the service worker ever serves a broken or stale page, ship a `sw.js` that unregisters itself and clears its caches. Add the manifest early; add the service worker only after the golden path works end to end. Test it by loading a fan page once, switching the phone to airplane mode and reloading.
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

The step-by-step lists are in each owner's `TASKS.md`. In short:

1. **A, first hour:** scaffold Next.js + TypeScript + Tailwind in the repo root, install every library (`npm i @supabase/supabase-js qrcode.react html5-qrcode zod`), Supabase helpers, apply both migrations, fallback campaign + `npm run seed`, API skeleton, manifest, deploy to Vercel. Then tell B the contracts are frozen.
2. **B, at the same time:** all four public screens with mock data.
3. **Together, around hour 8:** the full journey on real phones, on a hotspot.
4. **Polish, then the service worker** once the journey works end to end.
5. **Feature freeze about 8 hours before the pitch.** After it: only bug fixes, demo data and the backup video.

Use polling for the leaderboard unless there is spare time to add Realtime safely. Test and present on phone data or a hotspot, not the venue Wi-Fi.

## 12. Minimum verification

Do not add a large test suite just for coverage. At minimum:

1. **One focused redemption test** proving that a valid token succeeds once and the same token is rejected on the second attempt.
2. Manually smoke-test the complete organizer → QR → guest quiz → score → reward → redemption → analytics path on real phones.
3. Run `npx tsc --noEmit` and `npm run build` before calling the demo ready.
4. Before each merge into `main`, run the `stageplay-reviewer` subagent on the diff and fix every BLOCKING finding.

Do not claim a feature works unless the relevant check has actually passed. Report unfinished items plainly. At hand-in, the README gets a short table of what works and what does not.

## 13. First-session instruction

Do not inspect a nonexistent application architecture or spend time proposing alternative stacks. At the start of a session, say whether you are working for A or B, read that owner's `CLAUDE.md` and `TASKS.md`, and take the first unchecked task (or run `/task`). Keep the scope to one complete quiz campaign and one verified reward redemption.


# Person A brief: data + API

You work for **A**. The root `CLAUDE.md` rules apply; this file adds what is specific to A. Read `TASKS.md` in this folder before any task.

Since 12 Dec, A does **no screens**. All pages (including organizer and analytics) belong to B. A owns the database, the API, the AI routes, the seed, the deploy, the tests and the merges.

## Your folders (edit only these)

- `src/app/(a-backend)/api/**`: every Route Handler
- Shared files, which only you edit: `src/lib/**`, `src/components/ui/**`, `supabase/**`, `scripts/**`, `docs/API_CONTRACT.md`, `src/app/manifest.ts`, `src/app/layout.tsx`, global styles, `package.json`, config files, `.env.example`, `.claude/**`

Never edit `src/app/(b-frontend)/**`. If B's code needs a change, tell B what and why.

## What you are responsible for

1. The contract: `docs/API_CONTRACT.md` + `src/lib/types.ts` + `supabase/migrations/0001_init.sql`, frozen early so B never waits.
2. The four things that protect the demo: idempotent join and submit, HMAC reward token, `issue_reward` (stock) and `redeem_reward` (one-time), all-RLS with no anon access.
3. AI with fallbacks: campaign draft from a fact sheet, sponsor report from numbers only.
4. `npm run seed`: the demo campaign (active, small stock, one age-restricted variant if useful) + a `SIMULARE` campaign with festival-scale numbers.
5. The deployed URL on Vercel, early, so phones can test on HTTPS.
6. Merging into `main`: run the `stageplay-reviewer` subagent on each branch before merging.

## When you change a contract

Update `docs/API_CONTRACT.md` and `src/lib/types.ts` in the same commit and tell B in one line what changed. Never change a contract silently.

## Definition of done (each task)

- [ ] It does what the task's "done when" says, checked for real (request sent, test run), not assumed.
- [ ] `npx tsc --noEmit` passes.
- [ ] No secret in the diff; service-role key, `BOOTH_PIN`, `REWARD_TOKEN_SECRET` and AI key only in server code.
- [ ] The task is ticked in `TASKS.md` with a one-line note.
- [ ] Committed on your branch with a short message.

## Stop and ask the human when

- Supabase or Vercel needs a login, a key or an env var you do not have.
- A change would alter the API contract or the database schema after it was frozen.
- Something outside your folders needs to change.
- A check fails and the fix is not obvious after one try.

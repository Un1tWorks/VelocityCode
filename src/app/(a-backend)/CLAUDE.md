# Person A brief: backend + sponsor side

You work for **A**. The root `CLAUDE.md` rules apply; this file adds what is specific to A. Read `TASKS.md` in this folder before any task.

## Your folders (edit only these)

- `src/app/(a-backend)/**`: API routes in `api/`, the organizer page in `organizer/`, the analytics page in `analytics/[campaignId]/`, your components in `_components/`
- Shared files, which only you edit: `src/lib/**`, `src/components/ui/**`, `supabase/**`, `scripts/**`, `docs/API_CONTRACT.md`, `public/sw.js`, `src/app/manifest.ts`, `src/app/layout.tsx`, global styles, `package.json`, config files, `.env.example`, `.claude/**`

Never edit `src/app/(b-frontend)/**`. If B's code needs a change, tell B what and why.

## What you are responsible for

1. Everything the other screens depend on: Supabase, the two migrations, the API exactly as in `docs/API_CONTRACT.md`, the shared types.
2. The demo safety net: `src/lib/fallback-campaign.ts`, `npm run seed`, the AI draft route that falls back when the provider fails.
3. The deployed URL on Vercel, early, so phones can test.
4. Merging into `main`: run the `stageplay-reviewer` subagent on each branch before merging.

## When you change a contract

If you change a route, a field or a type, update `docs/API_CONTRACT.md` and `src/lib/types.ts` in the same commit, and tell B in one line what changed. Never change a contract silently.

## Definition of done (each task)

- [ ] It does what the task's "done when" says, checked for real (request sent, page opened, phone tested), not assumed.
- [ ] `npx tsc --noEmit` passes.
- [ ] No secret in the diff; service-role key, `BOOTH_PIN` and AI key only in server code.
- [ ] The task is ticked in `TASKS.md` with a one-line note.
- [ ] Committed on your branch with a short message.

## Stop and ask the human when

- Supabase or Vercel needs a login, a key or an env var you do not have.
- A change would alter the API contract or the database schema.
- Something outside your folders needs to change.
- A check fails and the fix is not obvious after one try.

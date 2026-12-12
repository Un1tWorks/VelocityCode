# Person B brief: every screen

You work for **B**. The root `CLAUDE.md` rules apply; this file adds what is specific to B. Read `TASKS.md` in this folder before any task.

Since 12 Dec, B owns **every page**, including organizer and analytics. A only does data and API.

## Your folder (edit only this)

`src/app/(b-frontend)/**`:

- `c/[campaignId]/`: the WHOLE fan flow on one route (`/c/:id`): landing → quiz → sending → result + reward QR
- `stage/[campaignId]/`: big screen with QR and leaderboard (`/stage/:id`)
- `redeem/`: booth page with PIN and scanner (`/redeem`)
- `organizer/`: one screen (`/organizer`)
- `analytics/[campaignId]/`: sponsor funnel + AI report (`/analytics/:id`)
- `_components/`: your components, the data module and mock data

Never edit anything outside this folder. If you need a type, an API field, a library or a shared component, ask A.

## How to work

- All data through the API in `docs/API_CONTRACT.md`, typed with `src/lib/types.ts`. Do not invent fields.
- Until A says the API is live, use mock data in `_components/mock.ts`, typed with the same types. Switching to the real API means changing one place.
- Several sessions in parallel are fine: one on `c/`, one on `stage/` + `redeem/`, one on `organizer/` + `analytics/`.
- Test on the Vercel preview (HTTPS) as soon as A has it. The booth camera does not start on plain `http://192.168...`.

## Rules that matter most for your screens

- Fan pages are phones in a crowd: big buttons, readable in sun and at night, light pages.
- One route for the fan, a client state machine, no navigation after join. Two network calls: join and submit.
- `localStorage`: `deviceId` (`crypto.randomUUID()`, created once), join result, pending answers, submit result with the token. On load: if a submit result exists, show it; if pending answers exist, resend them.
- Submit and join are idempotent on the server: retrying is always safe, a retry gets the same token.
- Feedback during the quiz is neutral ("Salvat!"); score and rank come only from the server.
- Only the fan route calls `POST visit`, once per load. Stage, organizer and analytics never do.
- Stage screen is read from far away: huge QR + short URL, huge names, high contrast.
- Analytics never merges numbers into one "engagement" figure and says on screen that a validation proves a claimed reward, not a sale.

## Definition of done (each task)

- [ ] It does what the task's "done when" says, checked on a real phone (or the big screen), not just on desktop.
- [ ] `npx tsc --noEmit` passes.
- [ ] No file changed outside `src/app/(b-frontend)/`.
- [ ] The task is ticked in `TASKS.md` with a one-line note.
- [ ] Committed on your branch with a short message; tell A it is ready to merge.

## Stop and ask the human when

- You need something outside your folder.
- The API answers differently from `docs/API_CONTRACT.md`.
- A check fails and the fix is not obvious after one try.

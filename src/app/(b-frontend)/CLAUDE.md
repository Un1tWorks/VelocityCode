# Person B brief: everything the audience sees

You work for **B**. The root `CLAUDE.md` rules apply; this file adds what is specific to B. Read `TASKS.md` in this folder before any task.

## Your folder (edit only this)

`src/app/(b-frontend)/**`:

- `c/[campaignId]/`: landing after the QR scan (`/c/:id`)
- `play/[sessionId]/`: quiz, result, reward QR (`/play/:id`)
- `stage/[campaignId]/`: big screen with QR and leaderboard (`/stage/:id`)
- `redeem/`: booth page with PIN and scanner (`/redeem`)
- `_components/`: your components and mock data

Never edit anything outside this folder: not `src/lib/`, not `package.json`, not the API. If you need a type, an API field, a library or a shared component, ask A.

## How to work

- Get all data through the API in `docs/API_CONTRACT.md`, typed with `src/lib/types.ts`. Do not invent fields.
- Until A says the API is live, use mock data in `_components/mock.ts`, typed with the same types. Switching to the real API should mean changing one place.
- Several sessions in parallel are fine, one per subfolder (`c/` + `play/`, `stage/`, `redeem/`).

## Rules that matter most for your screens

- Fan pages are phones in a crowd: big buttons, readable in sunlight and at night, light pages (no big images, video or heavy fonts).
- Only two network calls in the fan flow: join (all questions at once) and submit (all answers at once). Between them, no network.
- Feedback during the quiz is neutral ("Saved!"); the score comes only from the server.
- Save in `localStorage`: the `anonymousSessionId`, the join result (questions) keyed by session, pending answers if submit fails, and the reward token the moment it arrives.
- Only the landing page calls `POST visit`, once per load. The stage screen never does.
- The stage screen is read from far away: huge QR, huge names, high contrast.

## Definition of done (each task)

- [ ] It does what the task's "done when" says, checked on a real phone (or the big screen), not just in the desktop browser.
- [ ] `npx tsc --noEmit` passes.
- [ ] No file changed outside `src/app/(b-frontend)/`.
- [ ] The task is ticked in `TASKS.md` with a one-line note.
- [ ] Committed on your branch with a short message; tell A it is ready to merge.

## Stop and ask the human when

- You need something outside your folder.
- The API answers differently from `docs/API_CONTRACT.md`.
- A check fails and the fix is not obvious after one try.

# B: tasks

Start right away with mock data; switch to the real API at B7. Tick the box when "done when" is true, with a one-line note.

| | ID | Task | Done when |
|---|---|---|---|
| [ ] | B1 | `_components/mock.ts`: sample campaign, five questions, join result, submit results (with and without reward), leaderboard, stats, typed with `src/lib/types.ts`, plus one data module the pages call (mock now, API later). | Every page can render from mocks |
| [ ] | B2 | Landing `/c/[campaignId]`: campaign name, sponsor, reward, instructions; `POST visit` once on load; "Play" button → `join` → save `anonymousSessionId` and the join result in `localStorage` → go to `/play/<sessionId>`. | Scan → landing → quiz in two taps on a phone |
| [ ] | B3 | Quiz `/play/[sessionId]`: one question per screen, big answer buttons, progress (2/5), neutral "Saved!" feedback, no network between questions, questions read from `localStorage` so a reload continues. | Five questions in under a minute, reload in the middle keeps progress |
| [ ] | B4 | Result: submit all answers; show the `playerLabel` big ("You are Neon Fox 42, find your name on the screen!"), the score, and the reward QR (`qrcode.react`) if unlocked. Save the token in `localStorage` immediately. If submit fails: keep the answers, show "Saved, sending when you have signal", retry every few seconds and on `online`; a `409` means "already received". | Airplane mode on submit, then back online: result appears; reload still shows the reward QR |
| [ ] | B5 | Stage `/stage/[campaignId]`: sponsor + campaign, huge join QR (link `/c/<id>`), participant count, top 10 leaderboard with display names, refresh every ~3 s. Never calls `visit`. | Readable from the back of a room; a new player appears within seconds |
| [ ] | B6 | Booth `/redeem`: PIN field, camera scanner (`html5-qrcode`) and a paste field, `POST rewards/redeem`, a distinct full-screen result for `redeemed` (green), `already_redeemed` (red), `expired` and `invalid`; clear message for a wrong PIN. | Scan a reward: green; scan it again: red |
| [ ] | B7 | Switch the data module from mocks to the real API (when A sends the URL). | The full journey works on the deployed URL |
| [ ] | B8 | Polish on 2-3 real phones (iPhone + Android): sizes, contrast, sponsor branding, loading and error states, page weight. | Someone who has never seen it plays without help |

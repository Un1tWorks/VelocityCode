# A: tasks

Do them in order. Tick the box when "done when" is true, with a one-line note. A1-A4 are the critical path: B and the testers wait for them.

| | ID | Task | Done when |
|---|---|---|---|
| [ ] | A1 | Scaffold Next.js App Router + TypeScript + Tailwind in the repo root (keep `CLAUDE.md`, `README.md`, `.gitignore`, `docs/`, the existing folders). `npm i @supabase/supabase-js qrcode.react html5-qrcode zod`. Empty pages for every route in both owner folders (`/c/[campaignId]`, `/stage/[campaignId]`, `/redeem`, `/organizer`, `/analytics/[campaignId]`). Manifest only, no service worker. Push. | `npm run dev` opens; every route shows a placeholder; B can pull |
| [ ] | A2 | Supabase project, `.env.local` (incl. `REWARD_TOKEN_SECRET`, `BOOTH_PIN` 6+ chars), a server-only Supabase helper in `src/lib/` (service role, `import "server-only"`). Apply `0001_init.sql`. Helpers: `rewardToken(rewardId)` (HMAC) and `sha256hex`. | A test query from a Route Handler returns rows |
| [ ] | A3 | `src/lib/fallback-campaign.ts` (content from `docs/facts/`, checked by a human) and `scripts/seed.ts` + `npm run seed`: wipes data, creates events + sponsors, the demo campaign `active` with `reward_stock` (e.g. 3 for the demo), `reward_expires_at` fixed, `activation_price_eur` 2500, and a `SIMULARE - ...` campaign filled with fake but plausible data (~3.100 visits, ~2.000 participants, ~1.000 verified redemptions). | `npm run seed` prints the `/c/<id>`, `/stage/<id>`, `/analytics/<id>` links for both |
| [ ] | A4 | Fan routes: `GET public`, `POST visit` (one per device), `POST join` (idempotent, display name, team, `result` when completed), `POST submit` (idempotent, server score, `issue_reward` rpc, `rank`), `GET leaderboard` (tie-break, teams). | curl: join twice → same session; submit twice → same token; stock 1 + two winners → second `out_of_stock` |
| [ ] | A5 | Deploy to Vercel with the env vars; send B and the testers the URL. | A phone on mobile data opens `/c/<id>` over HTTPS |
| [ ] | A6 | `POST rewards/redeem` (PIN with `timingSafeEqual`, `redeem_reward` rpc, `rewardTitle` + `ageRestricted`), `GET stats` (all fields incl. cost per verified redemption), `GET organizer/options`, `POST campaigns`, `POST activate`. The four tests from root `CLAUDE.md` section 12. | The four tests pass |
| [ ] | A7 | `POST ai/campaign-draft`: brief + fact sheet → whole activation; prompt forbids facts outside the sheet; 10 s timeout, zod, fallback with `source: "fallback"`. | With the key: a draft in < 10 s; without the key: the fallback, same shape |
| [ ] | A8 | `POST campaigns/:id/report`: AI report from the stats numbers only, template fallback. | Report numbers match `GET stats` exactly |
| [ ] | A9 | Security check: the two `curl` commands with the anon key (root `CLAUDE.md`, section 9) fail; `NEXT_PUBLIC_*` contains only the URL and the app URL. | Both curls return an error |
| [ ] | A10 | Final integration: merge B's branches after the reviewer, `npx tsc --noEmit`, `npm run build`, the full journey on 2-3 real phones on a hotspot. | Every step in `docs/DEMO.md` works on the deployed URL |

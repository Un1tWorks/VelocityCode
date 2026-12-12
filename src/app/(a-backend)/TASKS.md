# A: tasks

Do them in order. Tick the box when "done when" is true, with a one-line note.

| | ID | Task | Done when |
|---|---|---|---|
| [ ] | A1 | Scaffold Next.js App Router + TypeScript + Tailwind in the repo root (keep `CLAUDE.md`, `README.md`, `.gitignore`, the existing folders). Install all libraries at once: `npm i @supabase/supabase-js qrcode.react html5-qrcode zod`. Create empty pages for every route in both owner folders. Push. | `npm run dev` opens; every route shows a placeholder; B can pull and start |
| [ ] | A2 | Supabase project, `.env.local`, server and client helpers in `src/lib/`. Apply `0001_init.sql`, then `0002_display_name.sql`. | A test query from a Route Handler returns rows |
| [ ] | A3 | `src/lib/fallback-campaign.ts` (five questions, reward, sponsor; content from the pitch team) and `scripts/seed.ts` + `npm run seed` that wipes demo data and creates that campaign as `active`. | `npm run seed` prints the `/c/<id>` and `/stage/<id>` links |
| [ ] | A4 | Fan routes: `GET public`, `POST visit`, `POST join` (display name), `POST submit` (server score, reward token, only its hash stored), `GET leaderboard`. | A script or curl does join → submit and gets a score and a token |
| [ ] | A5 | Deploy to Vercel with the env vars; send B the URL. | A phone on mobile data opens `/c/<id>` |
| [ ] | A6 | Sponsor routes: `POST rewards/redeem` (PIN, `redeem_reward` rpc), `GET stats`, `POST campaigns`, `POST activate`, `POST ai/campaign-draft` with fallback. Add the one redemption test. | The same token returns `redeemed`, then `already_redeemed`; the test passes |
| [ ] | A7 | Organizer page: event/sponsor/objective form, "Generate with AI", edit the draft, create, activate, show the join QR and links to the stage screen and analytics. | A new campaign goes from the form to a scannable QR |
| [ ] | A8 | Analytics page: visits, participants, completions, average score, rewards, verified redemptions, redemption rate, each on its own, refreshing every few seconds. | Numbers change while someone plays; no number is merged with another |
| [ ] | A9 | PWA: `src/app/manifest.ts` early. Service worker `public/sw.js` only after the full journey works (rules in root `CLAUDE.md`). | Open a fan page, airplane mode, reload: it still opens |
| [ ] | A10 | Final integration: merge B's branches after the reviewer, `npx tsc --noEmit`, `npm run build`, the full journey on 2-3 real phones on a hotspot. | Every step in `docs/DEMO.md` works on the deployed URL |

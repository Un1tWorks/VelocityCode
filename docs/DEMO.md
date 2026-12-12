# STAGEPLAY demo plan

Owned by the pitch team. Fill in the blanks as the app comes together.

## The live demo (about 3 minutes)

1. Organizer page: type brand, artist and goal, press generate. The AI draft appears in seconds (fallback content if the AI is down). Activate.
2. The stage screen shows the join QR. **Ask the judges to scan it with their phones.**
3. Judges answer five questions. Each sees "You are Neon Fox 42" and finds their name on the stage leaderboard.
4. One judge unlocks a reward and shows the reward QR.
5. Booth page: enter the PIN, scan the reward. "Redeemed."
6. Scan the same reward again. "Already redeemed."
7. Analytics: visits, participants, completions, rewards, verified redemptions, each counted separately.

Demo URL: _(fill in)_ · Booth PIN: _(tell the presenter, not the slides)_

## Before going on stage

- [ ] `npm run seed` run: clean data and the demo campaign active.
- [ ] Laptop and every phone on the hotspot, not the venue Wi-Fi.
- [ ] Every page in the script opened once on the presenting laptop.
- [ ] Two spare phones already joined, in case the judges' phones fail.
- [ ] Backup video ready to play offline.
- [ ] Deck exported as PDF.
- [ ] Charger in the bag.

## Backup plan

| If this breaks | Do this |
|---|---|
| AI provider slow or down | The fallback campaign is generated instead; keep talking |
| Venue network | Hotspot; if that fails too, play the backup video |
| Judges' phones can't scan | Use the two pre-joined spare phones |
| Data messed up | `npm run seed` (10 seconds) |

## Backup video

Record the whole script above (screen recording of laptop + a phone). Re-record after any big change before the freeze. Optional: a Playwright script in `scripts/` that clicks through the flow with on-screen captions, so it can be re-recorded with one command.

## Hand-in checklist

- [ ] All branches merged or closed; `main` frozen.
- [ ] README: one-paragraph summary, demo URL, how to run, and a table of what works and what does not.
- [ ] Deck PDF + backup video link.
- [ ] Numbers in the deck match what the app actually shows.
- [ ] Rehearsed three times, timed, with the live demo.

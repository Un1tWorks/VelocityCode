# STAGEPLAY demo plan

Owned by the pitch team. Fill in the blanks as the app comes together.

## The live demo (about 3 minutes, choreographed)

The judges play WHILE we talk, not in a silent 2-minute gap.

1. **Slide 1 = the join QR, big, with a short URL under it.** "Scanati cu camera telefonului (nu din Instagram/WhatsApp)." The judges play while we present the problem.
2. Around minute 2: switch to the stage screen. Leaderboard with their names ("Neon Fox 42"). Each judge finds their own name.
3. A teammate on stage is the booth. The winner shows the reward QR; the booth scans it: **green**. Scans it again: **red, "deja folosit"**. Both on the big screen. The winner gets a real physical prize.
4. Organizer page (short): brief + fact sheet → "Genereaza cu AI" live → the whole activation appears → edit → activate. The fallback catches a slow AI.
5. Analytics: first the live campaign (honest small numbers), then the `SIMULARE` campaign at festival scale, clearly labelled. Funnel with % between steps, cost per verified visit, then "Genereaza raport": the AI writes the sponsor report from those numbers only.
6. Say it before the judges do: "o validare dovedeste ca premiul a fost ridicat, nu ca s-a cumparat ceva."

Demo campaign: built on a Global Records artist, questions from `docs/facts/`, checked twice by a human. A wrong question in front of their CEO buries us.

Demo URL: _(fill in)_ · Booth PIN: _(tell the presenter, not the slides)_

## Before going on stage

- [ ] `npm run seed` run: clean data, demo campaign active, SIMULARE campaign present.
- [ ] Rehearsed with ~15 phones from other teams, iPhone and Android, including opened from Instagram/WhatsApp.
- [ ] Laptop and every phone on the hotspot, not the venue Wi-Fi.
- [ ] Booth phone tested with the camera on the deployed HTTPS URL; paste fallback works.
- [ ] Every page in the script opened once on the presenting laptop.
- [ ] Two spare phones already joined, in case the judges' phones fail.
- [ ] The two anon-key `curl` checks fail (root `CLAUDE.md`, section 9).
- [ ] Backup video ready to play offline.
- [ ] Deck exported as PDF.
- [ ] Charger in the bag.

## Backup plan

| If this breaks | Do this |
|---|---|
| AI provider slow or down | The fallback appears instead; keep talking |
| Venue network | Hotspot; if that fails too, play the backup video |
| Judges' phones can't scan | Use the two pre-joined spare phones |
| Booth camera won't scan | Paste the token |
| Data messed up | `npm run seed` (10 seconds) |

## Backup video

Record the whole script above (laptop screen + a phone). Re-record after any big change before the freeze.

## Hand-in checklist

- [ ] All branches merged or closed; `main` frozen.
- [ ] README: one-paragraph summary, demo URL, how to run, and a table of what works and what does not.
- [ ] Deck PDF + backup video link.
- [ ] Numbers in the deck match what the app actually shows; simulated numbers are labelled as simulated.
- [ ] Rehearsed three times, timed, with the live demo.

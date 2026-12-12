---
name: task
description: Do one STAGEPLAY task end to end (orient, plan, build in your own folder, check, tick, commit). Use when asked to work on the next task or given a task ID like A4 or B3.
---

Argument: optional task ID (e.g. `B3`). Without it, take the first unchecked task in your owner's `TASKS.md`. If you do not know whether you work for A or B, ask before anything else.

1. **Orient.** Read your owner brief (`src/app/(a-backend)/CLAUDE.md` or `src/app/(b-frontend)/CLAUDE.md`), the task row in `TASKS.md` and its "done when", and the parts of `docs/API_CONTRACT.md` and `src/lib/types.ts` it touches.
2. **Plan in 3-5 lines** in the chat: files to create or change (all inside your folders), API routes used, how you will check it. If the plan needs a change outside your folders or to a contract, stop and ask.
3. **Build** the smallest version that meets "done when". Reuse the shared types; do not invent fields.
4. **Check for real**: run `npx tsc --noEmit`; open the page or call the route; for fan pages, check on a phone-sized viewport and say what you saw. If something looks off, say so.
5. **Hygiene**: `git diff --stat` shows only files inside your folders and no secrets.
6. **Record and commit**: tick the task in `TASKS.md` with a one-line note, commit code and the tick together as `<ID>: <what>` (for example `B3: quiz screen with offline progress`).
7. **Hand back**: what changed, how it was checked, what is not checked yet, and whether it is ready for A to merge. Do not push unless asked.

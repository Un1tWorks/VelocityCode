# AGENTS.md

The coding brief for this repository is `CLAUDE.md`. Read it fully before any task; it applies to every AI coding tool (Cursor, Codex, Gemini CLI, Claude Code).

Start every session by saying whether you work for A (backend + sponsor side) or B (everything the audience sees), then read that owner's brief and task list: `src/app/(a-backend)/CLAUDE.md` + `TASKS.md`, or `src/app/(b-frontend)/CLAUDE.md` + `TASKS.md`. Edit only that owner's folders.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# STAGEPLAY

Platformă B2B care transformă sponsorizarea evenimentelor în interacțiune măsurabilă cu publicul. Proiect pentru HACKSTAGE 2026, București.

**Fluxul principal:** creare campanie → intrare prin QR → joc → recompensă → validare o singură dată → rapoarte.

Regulile de dezvoltare sunt în [CLAUDE.md](CLAUDE.md). Citește-l înainte să scrii cod.

## Cine unde lucrează

| | Folder | Instrucțiuni | Ce are de făcut |
|---|---|---|---|
| **A** (backend + partea sponsorului) | [`src/app/(a-backend)/`](src/app/(a-backend)/) | [CLAUDE.md](src/app/(a-backend)/CLAUDE.md) | [TASKS.md](src/app/(a-backend)/TASKS.md) |
| **B** (tot ce vede publicul) | [`src/app/(b-frontend)/`](src/app/(b-frontend)/) | [CLAUDE.md](src/app/(b-frontend)/CLAUDE.md) | [TASKS.md](src/app/(b-frontend)/TASKS.md) |

În Claude Code: pornești din rădăcina repo-ului, spui „lucrez pentru B” (sau A) și rulezi `/task`.

- Contractul API: [docs/API_CONTRACT.md](docs/API_CONTRACT.md)
- Tipurile comune: [src/lib/types.ts](src/lib/types.ts)
- Baza de date: [supabase/migrations/](supabase/migrations/)
- Demo-ul, planul de backup și predarea: [docs/DEMO.md](docs/DEMO.md)
- Pitch: [PITCH.md](PITCH.md)

## Stare

Proiect la început: aplicația nu este încă scrisă.

## Secrete

Repository-ul este public. Cheile API și parolele stau în fișiere `.env` locale, care nu se urcă în Git.

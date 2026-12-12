# Ce s-a schimbat pe 12 dec (dupa feedback)

Cod inca nu exista, deci schimbarile sunt in contract, schema si instructiuni. Cine porneste Claude Code citeste ca de obicei CLAUDE.md + TASKS.md-ul lui.

## Tehnic
- **Premiile nu se mai pierd la semnal slab.** Join si submit sunt idempotente: al doilea submit intoarce acelasi scor, acelasi loc si acelasi token (HTTP 200, nu 409). Tokenul e `HMAC(REWARD_TOKEN_SECRET, rewardId)`, in DB doar hash-ul.
- **Stoc de premii:** `campaigns.reward_stock`, scazut in aceeasi tranzactie cu emiterea (functia SQL `issue_reward`). Stoc 0 → "Stoc epuizat".
- **Premii cu restrictie de varsta:** `reward_age_restricted` → booth-ul arata "VERIFICA ACTUL".
- **Leaderboard cu departajare:** scor, apoi durata pe server, apoi cine a terminat primul.
- **O vizita per device** (`deviceId` in localStorage), nu la fiecare reload.
- **Securitate:** RLS era deja pus si `redeem_reward` era deja revocat de la anon. In plus: revoke implicit pe toate functiile noi, iar cheia anon a disparut complet din client si din `.env.example`.
- **O singura migratie:** `0002_display_name.sql` sters, coloana e in `0001`.
- **Service worker scos.** Ramane doar manifestul.
- **Fanul are o singura ruta:** `/c/[campaignId]` face tot (landing, quiz, rezultat). `/play` nu mai exista.
- **Event si sponsor din seed**, fara UI de creare (`GET /api/organizer/options`).
- **AI:** genereaza toata activarea din brief + fisa de fapte verificata (`docs/facts/`), plus raportul pentru sponsor, scris doar din cifrele reale (`POST /api/campaigns/:id/report`). Timeout, zod, fallback.
- **Analytics:** funnel cu procente, cost per vizita dovedita, campanie `SIMULARE` separata in seed.
- **Crowd battle:** coloana `team` exista si leaderboard-ul intoarce scor pe echipe. UI doar daca ramane timp.
- **Teste:** 4 in loc de 1 (redeem dublu, submit dublu, join dublu, stoc epuizat).

## Echipa
- **A:** doar DB + API + AI + seed + deploy + teste + merge.
- **B:** toate ecranele, inclusiv organizer si analytics.
- **Ceilalti 4:** 2 testeaza pe telefoane la fiecare deploy, 1 scrie fisa de fapte (`docs/facts/`), 1 face pitch-ul + mesaje la brand manageri + video de backup.

## Pitch
Vezi `PITCH.md` si `docs/DEMO.md`: bucla verificata (nu quiz-ul), vandut organizatorului ca inventar nou, un singur pret cu calcul (ipoteza), QR pe primul slide, un coleg e booth-ul pe scena.

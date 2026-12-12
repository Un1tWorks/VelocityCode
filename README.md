# BOP-IT!

**Transformă logo-urile sponsorilor de la festival în vizite verificate la stand.**

**Încearcă live: https://bop-it.vercel.app** (din browser, fără aplicație)

## Încearcă în 2 minute

1. Deschide **ecranul mare** pe laptop: https://bop-it.vercel.app/stage/5eed0000-0000-4000-8000-000000000010
2. Scanează QR-ul cu **camera telefonului** (nu din Instagram sau WhatsApp) și joacă: 5 întrebări, sub un minut.
3. Numele tău apare în clasament în câteva secunde. Cu scor destul de mare primești un QR de premiu.
4. **Standul** validează premiul o singură dată: https://bop-it.vercel.app/redeem (PIN-ul îl dăm la cerere)
5. **Sponsorul** vede cifrele și raportul AI: https://bop-it.vercel.app/analytics/5eed0000-0000-4000-8000-000000000010
6. Aceleași cifre la scară de festival (simulare, etichetată ca atare): https://bop-it.vercel.app/analytics/5eed0000-0000-4000-8000-000000000020
7. **Organizatorul** face o campanie nouă cu AI în câteva secunde: https://bop-it.vercel.app/organizer

## Ce face

- Fanul scanează un QR, joacă un quiz scurt despre artist și câștigă un premiu de la sponsor. Fără cont, fără aplicație.
- Premiul e un cod unic emis de server, validat la stand o singură dată. A doua scanare e respinsă.
- Sponsorul vede cifre separate, nu un "engagement" la grămadă: vizite, participanți, quiz-uri terminate, premii deblocate, premii ridicate la stand, rata de ridicare, cost per premiu ridicat.
- AI-ul generează campania din câteva fapte verificate despre artist și scrie raportul pentru sponsor doar din cifrele reale. Dacă AI-ul nu răspunde, apare automat o variantă de rezervă.
- Merge și cu semnal slab: tot jocul folosește 2 cereri, iar răspunsurile se retrimit singure.

## Ce merge și ce nu (MVP)

**Merge, pe date reale:** quiz-ul cap-coadă, clasamentul live, validarea unică la stand (PIN verificat primul, limită de încercări), cifrele sponsorului, raportul AI, campania generată cu AI.

**Încă nu:** conturi pentru sponsori, integrare cu casa de marcat și ticketing, limitare pe persoană (din incognito apari ca jucător nou). Contul de fan de la `/app` (puncte, alte jocuri, standuri) e un concept pe date demo.

## Tehnic

Next.js, TypeScript, Tailwind, Supabase (Postgres, emitere și validare atomică a premiilor), Vercel, Gemini. Scorul se calculează pe server, iar răspunsurile corecte nu ajung niciodată pe telefon.

Pentru dezvoltatori: [CLAUDE.md](CLAUDE.md), [docs/API_CONTRACT.md](docs/API_CONTRACT.md), [docs/DEMO.md](docs/DEMO.md).

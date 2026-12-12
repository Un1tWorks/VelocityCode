# Prompt complet: STAGEPLAY

Construiește STAGEPLAY, proiect pentru HACKSTAGE 2026, București. Citește întâi `CLAUDE.md`: este sursa de adevăr pentru produs. Acest prompt îl rezumă și adaugă cerințele noi. Păstrează numele STAGEPLAY dacă nu confirmă căpitanul echipei altceva.

## 1. Produsul

STAGEPLAY este o platformă B2B de activare a sponsorizărilor, cu AI, care transformă sponsorizarea pasivă în interacțiune măsurabilă. Organizatorii și brandurile creează campanii; fanii intră prin QR, joacă și pot debloca o recompensă; personalul sponsorului o validează; organizatorii și sponsorii văd rezultatele.

Fluxul complet este produsul:
**campanie → QR → participare → interacțiune live → recompensă → validare o singură dată → raportare.**

Nu este doar un quiz sau un joc cu QR. Nu prezenta QR-ul, quizul sau clasamentul ca fiind unice. Diferențierea (ipoteză de validat) este sistemul integrat și reutilizabil care leagă participarea digitală de activarea reală și de validarea recompensei.

## 2. Problema și valoarea

Sponsorizarea clasică oferă vizibilitate (logo-uri, bannere, standuri) fără să dovedească implicarea, iar activările unice sunt scumpe de refăcut.

- **Organizatori:** produs reutilizabil, mai multă valoare pentru sponsori, rapoarte măsurabile.
- **Sponsori:** participare, vizite la stand, recompense distribuite și validate.
- **Fani:** activitate scurtă și distractivă, competiție, premiu, fără instalare sau înregistrare lungă.
- **Agenții:** campanii reutilizate pentru mai mulți clienți.

## 3. Rolul nostru

Echipa noastră face partea de **UI**. Construiește interfețele peste tipuri și contracte API clare. Ce este simulat (mock) se marchează vizibil în cod și în demo. Regulile de backend de mai jos sunt obligatorii pentru oricine îl implementează. Nu afișa niciodată un succes pe care backend-ul nu l-a înregistrat.

## 4. Tehnologii

Next.js, TypeScript, Tailwind. PWA cu Service Worker și IndexedDB. PostgreSQL (Docker local, Supabase pentru demo), Drizzle, Zod. Actualizare live prin polling. Publicare pe Vercel. Un singur proiect. Interfață în română, mobile-first. Fără aplicație nativă.

## 5. Utilizatori și interfețe

Un singur backend comun, cu permisiuni pe rol:

1. **Admin / organizator** (laptop).
2. **Participant** (telefon).
3. **Ecran de scenă** (ecran mare).
4. **Validare la stand** (telefon, doar personal autorizat).
5. **Site de prezentare** (public).

## 6. Fluxul principal

1. Organizatorul creează campania: eveniment, sponsor, obiectiv, tip de joc, durată, identitate vizuală, recompensă.
2. AI-ul propune conținutul; organizatorul îl verifică și îl editează.
3. Organizatorul activează campania; se generează QR-ul și linkul.
4. Fanul scanează și intră rapid, ca invitat sau cu brățara.
5. Fanul face o activitate scurtă (quiz pentru MVP).
6. Serverul validează și salvează rezultatul; clasamentul se actualizează.
7. Participantul eligibil primește un cod de recompensă unic.
8. Personalul îl scanează; serverul verifică existența, campania, expirarea și folosirea anterioară, apoi înregistrează validarea exact o dată.
9. Panoul organizatorului și al sponsorului arată rezultatele.

## 7. Site de prezentare

- Hero cu explicația produsului și buton spre demo.
- Cum funcționează: QR → joc → recompensă → validare.
- Beneficii pentru organizatori, sponsori și participanți.
- Contact.

### Navigație: push-down drawer
- La apăsarea meniului, TOT site-ul alunecă în jos și dezvăluie linkurile dedesubt. Meniul nu se suprapune peste pagină.
- Butonul devine X. Se închide cu Escape, la click pe un link sau pe pagina împinsă.
- Animație fluidă, accesibilă de la tastatură, cu respectarea `prefers-reduced-motion`.

## 8. Admin

Zonă protejată în același site.

- Evenimente, sponsori, campanii: creare, editare, stări `draft`, `active`, `paused`, `completed`.
- Activare campanie și cod QR.
- Branduri: logo, culori, poziția pe hartă, jocuri și misiuni.
- Întrebări, variante, răspuns corect, puncte, feedback, mesaje programate.
- Configurare recompensă și expirare.
- Statistici (secțiunea 14).
- Participanții nu au acces. Autentificarea demo arată unde se leagă cea reală.

## 9. Aplicația participantului (PWA)

- Intrare prin QR de pe brățară sau din campanie.
- Codul conține doar un identificator opac, fără nume sau date personale. Numele și statutul „în festival” vin de la server.
- Datele reale de pe brățară cer acces la sistemul de bilete al organizatorului; pentru demo sunt simulate.
- Consimțământ înainte de afișare sau salvare, cu varianta „continuă ca invitat”. Colectează cât mai puține date.
- Un QR de brățară poate fi fotografiat: leagă accesul de primul dispozitiv sau cere o confirmare.
- Profil: prenume sau poreclă, progres, misiuni, recompense. În clasament apare doar prenumele sau porecla.
- Nu se poate intra într-o campanie inactivă.
- Definește comportamentul la refresh și la reintrare; nu permite trimiteri duble.

## 10. Harta festivalului

- Hartă demonstrativă originală a unui festival pe plajă: scene, intrări, standuri.
- Harta, logo-urile și grafica Beach, Please! se folosesc doar cu acordul lor. Fișierul hărții trebuie să poată fi înlocuit cu cel oficial.
- Zoom, deplasare cu degetul, pini pentru branduri, filtre.
- Pin: brand, jocuri, misiuni, recompensă.
- Branduri fictive în demo.

## 11. Offline-first

Internetul slab la scena principală nu trebuie să întrerupă jocul.

- Primul acces cere internet. Se descarcă întrebările, variantele, feedbackul, mesajele programate și harta.
- Fără internet, jocul continuă și trece automat la întrebarea următoare.
- Răspunsurile, progresul și scorul provizoriu se salvează în IndexedDB.
- Coadă de sincronizare: se trimite automat la reconectare și la redeschidere. Fiecare trimitere are ID unic, ca să nu se dubleze.
- Mesajele programate apar doar cât timp aplicația este deschisă.
- Indicator vizibil: online / offline / se sincronizează.
- Scorul final și recompensa le decide serverul după sincronizare. Validarea la stand cere internet.
- Nu generăm întrebări noi pe telefon și nu folosim modele AI locale sau servere la fața locului.
- Compromis cunoscut: pentru feedback offline, răspunsurile corecte ajung pe telefon și pot fi citite. Ține cont la premii valoroase.

## 12. Asistentul AI

- Formular: brand, obiectiv, public, ton, limbă, număr de întrebări, recompensă.
- Generează: concept, titlu, descriere, instrucțiuni, întrebări, variante, răspuns corect, feedback, mesaje programate, misiuni, textul recompensei.
- Apel doar de pe server; cheia stă în `.env`, niciodată în browser sau în Git.
- Răspuns JSON structurat, validat și curățat cu Zod înainte de salvare.
- Gestionează răspunsul invalid, timeout-ul și căderea serviciului.
- Totul intră ca ciornă; adminul editează, regenerează o întrebare și aprobă.
- Conținut de rezervă: campania și demo-ul merg și fără AI.
- AI-ul nu este chatbot liber, nu generează cod executabil, nu calculează scoruri și nu decide recompense.

## 13. Date și reguli obligatorii

**Entități:** evenimente (nume, loc, date); sponsori (nume, logo, brand); campanii (eveniment, sponsor, obiectiv, tip joc, stare, program, recompensă); participanți (ID anonim sau de sesiune); sesiuni de joc (scor, stare, început, sfârșit); întrebări; recompense (token sau hash, stare, expirare, data validării); validări (recompensă, campanie, dată, personal). Datele de business nu stau doar în browser.

**Reguli:**
- Scorul se calculează sau se validează pe server; clientul nu este de încredere.
- Token de recompensă unic și greu de ghicit, legat de participant și campanie.
- Validare atomică: două încercări simultane nu pot reuși amândouă.
- Duplicatele și codurile expirate sunt respinse.
- Orice acțiune verifică starea și regulile campaniei.
- Organizatorul gestionează campaniile; personalul doar validează.
- Secretele rămân pe server. Repository-ul este public.

## 14. Măsurare

Separat, niciodată un singur număr de „engagement”: scanări/vizite, participanți unici, porniri, finalizări, rată de finalizare, scor mediu, recompense deblocate, recompense validate, rată de validare, participare în timp. O scanare nu este un participant; o recompensă deblocată nu este validată; validarea nu dovedește o cumpărare.

## 15. Ecran de scenă și validare la stand

- **Scenă:** identitatea campaniei, QR, număr de participanți, clasament sau scor pe echipe, lizibil de la distanță.
- **Stand:** scanare sau introducere manuală; stări: valid, deja folosit, expirat, inexistent, fără internet.

## 16. Design

Estetică de festival: energică, contrast ridicat, lizibilă în soare și noaptea, identitate proprie. Butoane mari, utilizabile cu o mână. Stări de încărcare, gol, eroare și offline pe fiecare ecran.

## 17. Model de business (pentru pitch și site)

B2B; fanii folosesc gratuit. Surse: taxă pe activare, licență anuală pentru organizatori, pachet pentru agenții, servicii personalizate. Ipoteze nevalidate: 1.500–3.500 € pe activare, 4.000–10.000 € licență anuală. Nu le scrie în produs sau pe site ca prețuri stabilite.

## 18. Priorități MVP

- **P0:** model de date, contracte API, stocare, mediu comun de test.
- **P1:** campanie, QR, intrare, joc, scor pe server, clasament.
- **P2:** recompensă, validare, respingere duplicate și expirate, raportare.
- **P3:** AI, ecran de scenă, identitate sponsor.

Cerințele noi (site de prezentare, hartă, offline, brățară) nu au voie să întârzie P1 și P2. Ordinea pentru UI: sistem de design și navigație → fluxul participantului → validare și admin → offline → AI → scenă → hartă → site de prezentare.

**În afara MVP:** aplicații native, profiluri complexe, chat, 3D/AR, multe tipuri de jocuri, CRM/POS, plăți.

## 19. Cum lucrezi

1. Inspectează ce există și raportează: stack, ce merge din flux, ce lipsește, riscuri, plan.
2. Lucrează în felii mici și complete, fără dependențe inutile.
3. Testează scorul și validarea recompensei.
4. Verifică în browser pe mobil și desktop după fiecare pas, apoi commit.
5. Spune clar ce ai testat și ce nu. Întreabă doar când o decizie importantă este neclară.

Prioritate: flux complet → logică corectă → contracte consistente → mobil → UX clar → live stabil → finisaj.

## 20. Echipă și jurizare

Căpitanul decide direcția și pitch-ul. Stabiliți contractele devreme, integrați des, testați pe telefoane reale. Jurizare: **Impact 30%, Funcționalitate 25%, Originalitate 20%, Aplicabilitate 15%, Prezentare 10%**.

## 21. Gata când

1. Creez o campanie ca organizator.
2. Generez sau aleg conținutul (cu rezervă dacă AI-ul nu merge).
3. O activez și deschid QR-ul.
4. Intru ca fan fără cont complet și aleg un brand pe hartă.
5. Pornesc jocul, opresc internetul, termin, revin online și se sincronizează.
6. Văd clasamentul și numărul de participanți actualizate.
7. Deblochez o recompensă unică.
8. O validez la stand.
9. A doua încercare este respinsă.
10. Văd finalizarea, recompensa și validarea în rapoarte.

Testează pe telefoane și dispozitive separate. Pregătește o campanie, un QR și participanți de rezervă. Demo-ul nu trebuie să depindă de generarea AI live sau de o rețea bună.

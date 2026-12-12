import { getLang } from "./i18n";

// Textele fixe care vin de la server sau din datele demo sunt în română. Aici primesc perechea în engleză.
// Ce nu e în listă (scris de organizator sau de AI) rămâne exact cum a venit.
const whole: Record<string, string> = {
  "Un Red Bull": "A Red Bull",
  "Două Red Bull": "Two Red Bulls",
  "O doză Coca-Cola": "A can of Coca-Cola",
  "Răspunde corect și ia-ți premiul de la stand.": "Answer correctly and pick up your prize at the booth.",
  "Premiul se dă doar de la 18 ani.": "The prize is 18+ only.",
  "La ce festival ești acum?": "Which festival are you at right now?",
  "Pădurea Neon": "Neon Forest", "Orașul Cântă": "City Sings", "La un picnic": "At a picnic",
  "Un bilet de tren": "A train ticket", "O umbrelă": "An umbrella", "Un abonament la sală": "A gym membership",
  "Ce brand a pregătit jocul?": "Which brand made this game?",
  "Unde îți iei premiul?": "Where do you pick up your prize?",
  "La intrare": "At the entrance", "Pe scenă": "On stage", "Vine prin poștă": "It comes by post",
  "De câte ori poți folosi codul premiului?": "How many times can you use the prize code?",
  "O singură dată": "Only once", "De două ori": "Twice", "De cinci ori": "Five times", "Oricât": "As often as you like",
  "SIMULARE: o zi de festival, 155.000 de oameni": "SIMULATION: a festival day, 155,000 people",
  "SIMULARE - zi de festival, 155.000 de oameni": "SIMULATION: a festival day, 155,000 people",
  // Campania de rezervă a serverului (src/lib/fallback-campaign.ts), scrisă fără diacritice.
  "Quiz muzical (intrebari provizorii)": "Music quiz (placeholder questions)",
  "Premiu de la standul sponsorului": "A prize from the sponsor's booth",
  "Cinci intrebari rapide.": "Five quick questions.",
  "Raspunde la 5 intrebari.": "Answer 5 questions.",
  "Cu 30 de puncte sau mai mult castigi un premiu.": "Score 30 points or more to win a prize.",
  "Premiul se ridica de la standul sponsorului.": "Pick up the prize at the sponsor's booth.",
  "Scaneaza, joaca, castiga": "Scan, play, win",
  "Cate clape are un pian standard?": "How many keys does a standard piano have?",
  "Cate corzi are o chitara clasica standard?": "How many strings does a standard classical guitar have?",
  "Ce inseamna BPM in muzica?": "What does BPM mean in music?",
  "Cati muzicieni canta intr-un cvartet?": "How many musicians play in a quartet?",
  "Ce cere semnul \"forte\" (f) intr-o partitura?": "What does the “forte” (f) sign ask for in a score?",
  "Sa canti tare": "Play loudly", "Sa canti incet": "Play softly", "Sa canti repede": "Play fast", "Sa faci o pauza": "Take a rest",
  // Raportul făcut din șablon (src/lib/sponsor-report.ts) și notele fixe de la finalul lui.
  "O validare la stand dovedeste ca premiul a fost ridicat, nu ca s-a facut o vanzare.": "A validation at the booth proves the prize was picked up, not that a sale was made.",
  "Cifrele provin dintr-o simulare, nu dintr-un eveniment real.": "The numbers come from a simulation, not a real event.",
  "Mareste stocul de premii: mai multi fani s-au calificat decat premiile disponibile.": "Prepare more prizes: more fans qualified than there were prizes.",
  "Unii participanti nu au terminat quiz-ul: intrebari mai scurte pot creste numarul de quiz-uri completate.": "Some players didn't finish the quiz: shorter questions could help more of them reach the end.",
  "Nu toate premiile au fost ridicate: un anunt pe ecranul scenei poate trimite castigatorii la stand.": "Not every prize was picked up: a message on the stage screen can send winners to the booth.",
  "Pune codul QR pe ecranul scenei si la stand, ca mai multi vizitatori sa intre in joc.": "Put the QR code on the stage screen and at the booth, so more visitors join the game.",
  "Pastreaza ridicarea premiului simpla: un singur pas la stand, fara cozi.": "Keep prize pick-up simple: one step at the booth, no queues.",
};

const shapes: [RegExp, (...parts: string[]) => string][] = [
  [/^Provocarea (.+)$/, (s) => `The ${s} challenge`],
  [/^Cinci întrebări rapide pentru fanii (.+)\.$/, (a) => `Five quick questions for ${a} fans.`],
  [/^Ce poți câștiga la standul (.+)\?$/, (s) => `What can you win at the ${s} booth?`],
  [/^La standul (.+)$/, (s) => `At the ${s} booth`],
  [/^Scanează, joacă și câștigă la standul (.+)$/, (s) => `Scan, play and win at the ${s} booth`],
  // Regulile scrise de pagina organizatorului, în organizer/draft.tsx.
  [/^Răspunde la (o întrebare|\d+ întrebări)\.$/, (n) => `Answer ${n === "o întrebare" ? "one question" : `${parseInt(n)} questions`}.`],
  [/^Un răspuns corect îți aduce premiul\.$/, () => "One right answer wins you the prize."],
  [/^Cel puțin (\d+) răspunsuri corecte îți aduc premiul\.$/, (n) => `At least ${n} right answers win you the prize.`],
  [/^Quiz (.+) la (.+)$/, (s, e) => `${s} quiz at ${e}`],
  [/^Cinci intrebari rapide la (.+)\.$/, (e) => `Five quick questions at ${e}.`],
  [/^Premiul se ridica de la standul (.+)\.$/, (s) => `Pick up the prize at the ${s} booth.`],
  [/^Cu (\d+) de puncte sau mai mult castigi: (.+)\.$/, (n, r) => `Score ${n} points or more to win: ${known(r) ?? r}.`],
  [/^Scaneaza, joaca, castiga la standul (.+)$/, (s) => `Scan, play and win at the ${s} booth`],
  [/^Scorul mediu la quiz: (.+)\.$/, (n) => `Average quiz score: ${n}.`],
  [/^Rata de validare la stand \(premii validate \/ premii deblocate\): (.+)\.$/, (n) => `Booth validation rate (prizes validated / prizes won): ${n}.`],
  [/^(.+) fani s-au calificat dupa ce s-a terminat stocul de premii\.$/, (n) => `${n} fans qualified after the prizes ran out.`],
  [/^Cost per premiu validat: (.+) EUR, din pretul activarii de (.+) EUR\.$/, (a, b) => `Cost per validated prize: ${a} EUR, out of the ${b} EUR activation price.`],
  [/^Campania "(.+)"( pentru .+)?: (\S+) vizite, (\S+) participanti, (\S+) quiz-uri completate, (\S+) premii deblocate si (\S+) premii validate la stand\.$/,
    (name, sponsor, v, p, c, w, r) => `Campaign “${sv(name)}”${sponsor ? sponsor.replace(" pentru ", " for ") : ""}: ${v} visits, ${p} players, ${c} quizzes finished, ${w} prizes won and ${r} prizes validated at the booth.`],
];

function known(text: string): string | null {
  if (whole[text]) return whole[text];
  for (const [shape, say] of shapes) {
    const m = text.match(shape);
    if (m) return say(...m.slice(1));
  }
  return null;
}

/** Textul în limba aleasă. O descriere se traduce doar dacă se cunosc toate propozițiile ei, ca să nu iasă pe jumătate. */
export function sv(text: string): string {
  if (getLang() === "ro") return text;
  const all = known(text);
  if (all) return all;
  const parts = text.split(/(?<=\.) /).map(known);
  return parts.every((x) => x !== null) ? parts.join(" ") : text;
}

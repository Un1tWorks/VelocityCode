// DATE DEMO pentru contul de fan. Festivalul, artiștii, melodiile, știrile și sponsorii sunt fictivi.
// Contractul API nu are încă rute pentru ele: ecranele le cer doar prin api.ts.
import type { Team } from "@/lib/types";

export type StageId = "mare" | "dig";
type Ask = { prompt: string; options: string[]; right: number };
export type Artist = {
  id: string; name: string; genre: string; stage: StageId;
  /** Minute de la miezul nopții. */
  start: number; end: number;
  /** Culorile luminilor, luate din poza artistului. */
  a: string; b: string;
  songs: string[]; facts: string[];
  coupon: { brand: string; title: string; where: string };
  asks: [Ask, Ask];
};

const at = (h: number, m = 0) => h * 60 + m;

export const stages: Record<StageId, string> = { mare: "Scena mare", dig: "Scena Dig" };

export const artists: Artist[] = [
  {
    id: "trio-asfalt", name: "Trio Asfalt", genre: "Rock de garaj", stage: "dig", start: at(19, 30), end: at(20, 30),
    a: "#dcdce8", b: "#8d8da3",
    songs: ["Banda a treia", "Semafor", "Kilometrul zero", "Faruri", "Plouă pe bord"],
    facts: ["Repetă într-o fostă spălătorie auto.", "Toba mare e făcută dintr-un butoi.", "„Semafor” are exact trei acorduri."],
    coupon: { brand: "McDonald's", title: "Un Big Mac", where: "Standul McDonald's, lângă Poarta B" },
    asks: [
      { prompt: "Unde repetă Trio Asfalt?", options: ["Într-un subsol de bloc", "Într-o fostă spălătorie auto", "Pe un acoperiș", "Într-un autobuz"], right: 1 },
      { prompt: "Din ce e făcută toba lor mare?", options: ["Dintr-o cadă", "Dintr-o anvelopă", "Dintr-un butoi", "Dintr-o valiză"], right: 2 },
    ],
  },
  {
    id: "delta-sun", name: "Delta Sun", genre: "House de plajă", stage: "mare", start: at(19, 45), end: at(20, 55),
    a: "#ffab3d", b: "#ff5a45",
    songs: ["Sare și soare", "Valul șapte", "Plaja fără ceas", "Ora de aur", "Nisip în boxe"],
    facts: ["Mixează mereu desculț.", "Sunetul din „Valul șapte” e înregistrat pe mal.", "Începe concertul exact la apus."],
    coupon: { brand: "adidas", title: "O șapcă adidas", where: "Standul adidas, la intrarea pe plajă" },
    asks: [
      { prompt: "Cum mixează Delta Sun?", options: ["Cu mănuși", "Cu spatele la public", "Stând pe scaun", "Desculț"], right: 3 },
      { prompt: "Când începe Delta Sun concertul?", options: ["La apus", "La miezul nopții", "La răsărit", "La prânz"], right: 0 },
    ],
  },
  {
    id: "iris-vale", name: "Iris Vale", genre: "Indie folk", stage: "dig", start: at(20, 50), end: at(21, 40),
    a: "#1fb9d4", b: "#e6fbff",
    songs: ["Polen", "Sera de sticlă", "Grădina de sus", "Mai rămâi", "Verde crud"],
    facts: ["Aduce o plantă pe scenă la fiecare concert.", "„Polen” a fost compusă la o harpă veche.", "Cere o melodie fără telefoane."],
    coupon: { brand: "Coca-Cola", title: "O doză Coca-Cola", where: "Standul Coca-Cola, barul de pe dig" },
    asks: [
      { prompt: "Ce aduce Iris Vale pe scenă la fiecare concert?", options: ["Un ceas", "O plantă", "O umbrelă", "Un câine"], right: 1 },
      { prompt: "La ce instrument a fost compusă „Polen”?", options: ["La pian", "La tobe", "La harpă", "La acordeon"], right: 2 },
    ],
  },
  {
    id: "nova-kane", name: "Nova Kane", genre: "Synth-pop", stage: "mare", start: at(21, 15), end: at(22, 15),
    a: "#6d4dff", b: "#ff5cc0",
    songs: ["Orbita doi", "Neon pe apă", "Fără gravitație", "Ultimul satelit", "Radio Cosmos"],
    facts: ["„Radio Cosmos” a fost scrisă într-un tren de noapte.", "Pe scenă cântă la keytar.", "Începe fiecare concert cu luminile stinse."],
    coupon: { brand: "Red Bull", title: "Un Red Bull, de la 18 ani", where: "Standul Red Bull, în dreapta scenei mari" },
    asks: [
      { prompt: "Unde a fost scrisă „Radio Cosmos”?", options: ["Într-un tren de noapte", "Pe o plajă", "Într-un lift", "La bunici"], right: 0 },
      { prompt: "La ce instrument cântă Nova Kane pe scenă?", options: ["La vioară", "La tobe", "La trompetă", "La keytar"], right: 3 },
    ],
  },
  {
    id: "night-orchard", name: "Night Orchard", genre: "Electronică lentă", stage: "dig", start: at(22, 10), end: at(23, 10),
    a: "#3f7bff", b: "#cfe0ff",
    songs: ["Meri la miezul nopții", "Livada", "Coaja lunii", "Frunze albastre", "Somn ușor, oraș"],
    facts: ["Sunt doi frați.", "Cântă cu o singură lampă pe scenă.", "„Livada” are nouă minute."],
    coupon: { brand: "Coca-Cola", title: "O lanternă Coca-Cola", where: "Standul Coca-Cola, barul de pe dig" },
    asks: [
      { prompt: "Cine sunt Night Orchard?", options: ["Trei vecini", "Doi colegi de liceu", "Doi frați", "Un tată și un fiu"], right: 2 },
      { prompt: "Cât durează „Livada”?", options: ["Două minute", "Nouă minute", "O oră", "Patru minute"], right: 1 },
    ],
  },
  {
    id: "vera-halo", name: "Vera Halo", genre: "Pop de stadion", stage: "mare", start: at(22, 45), end: at(24),
    a: "#ff2f1f", b: "#ffb3a6",
    songs: ["Cerc de foc", "Strig în alb", "Două umbre", "Aprinde tot", "Halo"],
    facts: ["Cântă ultima piesă din mijlocul publicului.", "Cercul de lumină de pe scenă are 12 metri.", "„Halo” nu a fost lansată niciodată, se aude doar live."],
    coupon: { brand: "Red Bull", title: "Două Red Bull, de la 18 ani", where: "Standul Red Bull, în dreapta scenei mari" },
    asks: [
      { prompt: "De unde cântă Vera Halo ultima piesă?", options: ["De pe acoperiș", "Din culise", "De pe o barcă", "Din mijlocul publicului"], right: 3 },
      { prompt: "Ce are special piesa „Halo”?", options: ["Se aude doar live", "E fără versuri", "Are trei limbi", "Durează un minut"], right: 0 },
    ],
  },
];

export const artistById = (id?: string) => artists.find((x) => x.id === id);

export const news: { time: string; title: string; text: string; artist?: string }[] = [
  { time: "20:56", artist: "iris-vale", title: "Iris Vale cântă acum pe Scena Dig", text: "Mai e loc în partea stângă a digului." },
  { time: "20:40", title: "Apă gratuită la toate cele trei cișmele", text: "La dig, lângă scena mare și în camping. Adu-ți paharul." },
  { time: "20:15", title: "Autobuzele de noapte pleacă din Poarta B", text: "La fiecare 20 de minute, până la 3 dimineața." },
  { time: "19:50", artist: "vera-halo", title: "Vera Halo pregătește o piesă nelansată", text: "Se aude doar aici, după miezul concertului." },
];

/** Ora festivalului: aceeași pe toate telefoanele, mereu în pauza dinaintea lui Nova Kane. */
export const demoSeconds = () => at(20, 57) * 60 + (Math.floor(Date.now() / 1000) % 900);

// Jocul ------------------------------------------------------------------

export type Round =
  | { kind: "tap"; id: string; prompt: string; options: string[] }
  | { kind: "side"; id: string; song: string }
  | { kind: "vote"; options: [string, string]; split: number }
  | { kind: "tune"; song: string; freq: number }
  | { kind: "shake" };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
function seed(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function build(artist: Artist) {
  const h = seed(artist.id);
  const others = artists.filter((x) => x !== artist);
  const own = h % 4;
  const options = [0, 1, 2].map((i) => others[(h + i) % others.length].songs[(h >>> 3) % 5]);
  options.splice(own, 0, artist.songs[1]);
  const rounds: Round[] = [
    { kind: "tap", id: "q1", prompt: artist.asks[0].prompt, options: artist.asks[0].options },
    { kind: "shake" },
    { kind: "side", id: "q2", song: artist.songs[3] },
    { kind: "tune", song: artist.songs[0], freq: 90 + (h % 160) / 10 },
    { kind: "tap", id: "q3", prompt: `Care melodie e de la ${artist.name}?`, options },
    { kind: "vote", options: [artist.songs[2], artist.songs[4]], split: 38 + (h % 25) },
    { kind: "side", id: "q4", song: others[(h >>> 5) % others.length].songs[2] },
    { kind: "tap", id: "q5", prompt: artist.asks[1].prompt, options: artist.asks[1].options },
  ];
  return { rounds, right: { q1: artist.asks[0].right, q2: 1, q3: own, q4: 0, q5: artist.asks[1].right } as Record<string, number> };
}

/** Fără răspunsurile corecte, ca în API: ele rămân pe server până la final. */
export async function getGame(artistId: string): Promise<Round[]> {
  return build(artistById(artistId)!).rounds;
}

export type Player = { name: string; score: number; seconds: number; team: Team; me?: boolean };
export type GameResult = { correct: number; total: number; score: number; seconds: number; won: boolean; code: string };

export async function submitGame(artistId: string, answers: Record<string, number>, seconds: number): Promise<GameResult> {
  await wait(900);
  const { right } = build(artistById(artistId)!);
  const ids = Object.keys(right);
  const correct = ids.filter((id) => answers[id] === right[id]).length;
  return {
    correct, total: ids.length, score: correct * 10, seconds, won: correct >= 3,
    code: `DEMO-${artistId.slice(0, 4).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  };
}

const first = ["Neon", "Lucky", "Solar", "Disco", "Turbo", "Velvet", "Cosmic", "Salty"];
const last = ["Fox", "Panda", "Wolf", "Owl", "Otter", "Lynx", "Crab", "Gull"];

/** Ordinea din contract: scor, apoi timp. */
export function ranking(artistId: string, me?: Player): Player[] {
  const h = seed(artistId);
  const list: Player[] = Array.from({ length: 24 }, (_, i) => {
    const r = seed(`${h}-${i}`);
    return { name: `${first[r % 8]} ${last[(r >>> 4) % 8]} ${10 + ((r >>> 8) % 90)}`, score: 10 * (1 + ((r >>> 12) % 5)), seconds: 24 + ((r >>> 16) % 34), team: r % 2 ? "left" : "right" };
  });
  if (me) list.push(me);
  return list.sort((x, y) => y.score - x.score || x.seconds - y.seconds);
}

/** Procente pentru votul de bis, stabile pentru fiecare artist. */
export function encoreVotes(artist: Artist, mine?: string): { song: string; percent: number }[] {
  const raw = artist.songs.map((song) => 12 + (seed(song) % 40) + (song === mine ? 1 : 0));
  const sum = raw.reduce((s, x) => s + x, 0);
  return artist.songs.map((song, i) => ({ song, percent: Math.round((raw[i] / sum) * 100) }));
}

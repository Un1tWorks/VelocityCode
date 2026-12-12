// DATE DEMO pentru contul de fan. Festivalul, artiștii, melodiile, știrile și sponsorii sunt fictivi.
// Contractul API nu are încă rute pentru ele: ecranele le cer doar prin api.ts.
import type { Team } from "@/lib/types";
import { tr } from "./i18n";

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

export const stages: Record<StageId, string> = { get mare() { return tr("Scena mare", "Main Stage"); }, get dig() { return tr("Scena Dig", "Pier Stage"); } };

export const artists: Artist[] = [
  {
    id: "trio-asfalt", name: "Trio Asfalt", get genre() { return tr("Rock de garaj", "Garage rock"); }, stage: "dig", start: at(19, 30), end: at(20, 30),
    a: "#dcdce8", b: "#8d8da3",
    songs: ["Banda a treia", "Semafor", "Kilometrul zero", "Faruri", "Plouă pe bord"],
    get facts() { return [tr("Repetă într-o fostă spălătorie auto.", "They rehearse in an old car wash."), tr("Toba mare e făcută dintr-un butoi.", "The bass drum is made from a barrel."), tr("„Semafor” are exact trei acorduri.", "“Semafor” has exactly three chords.")]; },
    coupon: { brand: "McDonald's", get title() { return tr("Un Big Mac", "A Big Mac"); }, get where() { return tr("Standul McDonald's, lângă Poarta B", "McDonald's booth, next to Gate B"); } },
    asks: [
      { get prompt() { return tr("Unde repetă Trio Asfalt?", "Where does Trio Asfalt rehearse?"); }, get options() { return [tr("Într-un subsol de bloc", "In the basement of a block of flats"), tr("Într-o fostă spălătorie auto", "In an old car wash"), tr("Pe un acoperiș", "On a rooftop"), tr("Într-un autobuz", "In a bus")]; }, right: 1 },
      { get prompt() { return tr("Din ce e făcută toba lor mare?", "What is their bass drum made from?"); }, get options() { return [tr("Dintr-o cadă", "A bathtub"), tr("Dintr-o anvelopă", "A tyre"), tr("Dintr-un butoi", "A barrel"), tr("Dintr-o valiză", "A suitcase")]; }, right: 2 },
    ],
  },
  {
    id: "delta-sun", name: "Delta Sun", get genre() { return tr("House de plajă", "Beach house"); }, stage: "mare", start: at(19, 45), end: at(20, 55),
    a: "#ffab3d", b: "#ff5a45",
    songs: ["Sare și soare", "Valul șapte", "Plaja fără ceas", "Ora de aur", "Nisip în boxe"],
    get facts() { return [tr("Mixează mereu desculț.", "Always mixes barefoot."), tr("Sunetul din „Valul șapte” e înregistrat pe mal.", "The sound in “Valul șapte” was recorded on the shore."), tr("Începe concertul exact la apus.", "Starts the show exactly at sunset.")]; },
    coupon: { brand: "adidas", get title() { return tr("O șapcă adidas", "An adidas cap"); }, get where() { return tr("Standul adidas, la intrarea pe plajă", "adidas booth, at the beach entrance"); } },
    asks: [
      { get prompt() { return tr("Cum mixează Delta Sun?", "How does Delta Sun mix?"); }, get options() { return [tr("Cu mănuși", "Wearing gloves"), tr("Cu spatele la public", "Facing away from the crowd"), tr("Stând pe scaun", "Sitting on a chair"), tr("Desculț", "Barefoot")]; }, right: 3 },
      { get prompt() { return tr("Când începe Delta Sun concertul?", "When does Delta Sun start the show?"); }, get options() { return [tr("La apus", "At sunset"), tr("La miezul nopții", "At midnight"), tr("La răsărit", "At sunrise"), tr("La prânz", "At noon")]; }, right: 0 },
    ],
  },
  {
    id: "iris-vale", name: "Iris Vale", genre: "Indie folk", stage: "dig", start: at(20, 50), end: at(21, 40),
    a: "#1fb9d4", b: "#e6fbff",
    songs: ["Polen", "Sera de sticlă", "Grădina de sus", "Mai rămâi", "Verde crud"],
    get facts() { return [tr("Aduce o plantă pe scenă la fiecare concert.", "Brings a plant on stage at every concert."), tr("„Polen” a fost compusă la o harpă veche.", "“Polen” was written on an old harp."), tr("Cere o melodie fără telefoane.", "Asks for one song without phones.")]; },
    coupon: { brand: "Coca-Cola", get title() { return tr("O doză Coca-Cola", "A can of Coca-Cola"); }, get where() { return tr("Standul Coca-Cola, barul de pe dig", "Coca-Cola booth, the bar on the pier"); } },
    asks: [
      { get prompt() { return tr("Ce aduce Iris Vale pe scenă la fiecare concert?", "What does Iris Vale bring on stage at every concert?"); }, get options() { return [tr("Un ceas", "A clock"), tr("O plantă", "A plant"), tr("O umbrelă", "An umbrella"), tr("Un câine", "A dog")]; }, right: 1 },
      { get prompt() { return tr("La ce instrument a fost compusă „Polen”?", "Which instrument was “Polen” written on?"); }, get options() { return [tr("La pian", "The piano"), tr("La tobe", "The drums"), tr("La harpă", "The harp"), tr("La acordeon", "The accordion")]; }, right: 2 },
    ],
  },
  {
    id: "nova-kane", name: "Nova Kane", genre: "Synth-pop", stage: "mare", start: at(21, 15), end: at(22, 15),
    a: "#6d4dff", b: "#ff5cc0",
    songs: ["Orbita doi", "Neon pe apă", "Fără gravitație", "Ultimul satelit", "Radio Cosmos"],
    get facts() { return [tr("„Radio Cosmos” a fost scrisă într-un tren de noapte.", "“Radio Cosmos” was written on a night train."), tr("Pe scenă cântă la keytar.", "Plays the keytar on stage."), tr("Începe fiecare concert cu luminile stinse.", "Starts every concert with the lights off.")]; },
    coupon: { brand: "Red Bull", get title() { return tr("Un Red Bull, de la 18 ani", "A Red Bull, 18+"); }, get where() { return tr("Standul Red Bull, în dreapta scenei mari", "Red Bull booth, right of the main stage"); } },
    asks: [
      { get prompt() { return tr("Unde a fost scrisă „Radio Cosmos”?", "Where was “Radio Cosmos” written?"); }, get options() { return [tr("Într-un tren de noapte", "On a night train"), tr("Pe o plajă", "On a beach"), tr("Într-un lift", "In a lift"), tr("La bunici", "At the grandparents' house")]; }, right: 0 },
      { get prompt() { return tr("La ce instrument cântă Nova Kane pe scenă?", "Which instrument does Nova Kane play on stage?"); }, get options() { return [tr("La vioară", "The violin"), tr("La tobe", "The drums"), tr("La trompetă", "The trumpet"), tr("La keytar", "The keytar")]; }, right: 3 },
    ],
  },
  {
    id: "night-orchard", name: "Night Orchard", get genre() { return tr("Electronică lentă", "Slow electronic"); }, stage: "dig", start: at(22, 10), end: at(23, 10),
    a: "#3f7bff", b: "#cfe0ff",
    songs: ["Meri la miezul nopții", "Livada", "Coaja lunii", "Frunze albastre", "Somn ușor, oraș"],
    get facts() { return [tr("Sunt doi frați.", "They are two brothers."), tr("Cântă cu o singură lampă pe scenă.", "They play with a single lamp on stage."), tr("„Livada” are nouă minute.", "“Livada” is nine minutes long.")]; },
    coupon: { brand: "Coca-Cola", get title() { return tr("O lanternă Coca-Cola", "A Coca-Cola lantern"); }, get where() { return tr("Standul Coca-Cola, barul de pe dig", "Coca-Cola booth, the bar on the pier"); } },
    asks: [
      { get prompt() { return tr("Cine sunt Night Orchard?", "Who are Night Orchard?"); }, get options() { return [tr("Trei vecini", "Three neighbours"), tr("Doi colegi de liceu", "Two high school classmates"), tr("Doi frați", "Two brothers"), tr("Un tată și un fiu", "A father and son")]; }, right: 2 },
      { get prompt() { return tr("Cât durează „Livada”?", "How long is “Livada”?"); }, get options() { return [tr("Două minute", "Two minutes"), tr("Nouă minute", "Nine minutes"), tr("O oră", "One hour"), tr("Patru minute", "Four minutes")]; }, right: 1 },
    ],
  },
  {
    id: "vera-halo", name: "Vera Halo", get genre() { return tr("Pop de stadion", "Stadium pop"); }, stage: "mare", start: at(22, 45), end: at(24),
    a: "#ff2f1f", b: "#ffb3a6",
    songs: ["Cerc de foc", "Strig în alb", "Două umbre", "Aprinde tot", "Halo"],
    get facts() { return [tr("Cântă ultima piesă din mijlocul publicului.", "Sings the last song from the middle of the crowd."), tr("Cercul de lumină de pe scenă are 12 metri.", "The ring of light on stage is 12 metres wide."), tr("„Halo” nu a fost lansată niciodată, se aude doar live.", "“Halo” was never released, you only hear it live.")]; },
    coupon: { brand: "Red Bull", get title() { return tr("Două Red Bull, de la 18 ani", "Two Red Bulls, 18+"); }, get where() { return tr("Standul Red Bull, în dreapta scenei mari", "Red Bull booth, right of the main stage"); } },
    asks: [
      { get prompt() { return tr("De unde cântă Vera Halo ultima piesă?", "Where does Vera Halo sing the last song?"); }, get options() { return [tr("De pe acoperiș", "On the roof"), tr("Din culise", "Backstage"), tr("De pe o barcă", "On a boat"), tr("Din mijlocul publicului", "In the middle of the crowd")]; }, right: 3 },
      { get prompt() { return tr("Ce are special piesa „Halo”?", "What's special about the song “Halo”?"); }, get options() { return [tr("Se aude doar live", "You only hear it live"), tr("E fără versuri", "It has no lyrics"), tr("Are trei limbi", "It's in three languages"), tr("Durează un minut", "It's one minute long")]; }, right: 0 },
    ],
  },
];

export const artistById = (id?: string) => artists.find((x) => x.id === id);

export const news: { time: string; title: string; text: string; artist?: string }[] = [
  { time: "20:56", artist: "iris-vale", get title() { return tr("Iris Vale cântă acum pe Scena Dig", "Iris Vale is on now at the Pier Stage"); }, get text() { return tr("Mai e loc în partea stângă a digului.", "There's still room on the left side of the pier."); } },
  { time: "20:40", get title() { return tr("Apă gratuită la toate cele trei cișmele", "Free water at all three fountains"); }, get text() { return tr("La dig, lângă scena mare și în camping. Adu-ți paharul.", "On the pier, by the main stage and at the campsite. Bring your cup."); } },
  { time: "20:15", get title() { return tr("Autobuzele de noapte pleacă din Poarta B", "Night buses leave from Gate B"); }, get text() { return tr("La fiecare 20 de minute, până la 3 dimineața.", "Every 20 minutes, until 3 in the morning."); } },
  { time: "19:50", artist: "vera-halo", get title() { return tr("Vera Halo pregătește o piesă nelansată", "Vera Halo is bringing an unreleased song"); }, get text() { return tr("Se aude doar aici, după miezul concertului.", "You'll only hear it here, halfway through the show."); } },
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
    { kind: "tap", id: "q3", prompt: tr(`Care melodie e de la ${artist.name}?`, `Which song is by ${artist.name}?`), options },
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

// DATE DEMO: totul este fictiv și generat din codul brățării.
// Același cod dă mereu același profil. Când A adaugă ruta de API,
// se schimbă doar `readBand`; ecranele rămân la fel.

import type { Team } from "@/lib/types";
import { tr } from "../i18n";

export type BandPass = {
  code: string;
  name: string;
  playerLabel: string;
  access: string;
  gate: string;
  day: number;
  team: Team;
  festival: Festival;
};

export type Festival = {
  prefix: string;
  name: string;
  place: string;
  days: number;
  color: string;
  ink: string;
  schedule: { time: string; artist: string; stage: string }[];
  games: { brand: string; name: string; prize: string; place: string }[];
};

export const festivals: Festival[] = [
  {
    prefix: "SW", name: "SunWave Beach Fest", place: "Plaja de Nord", days: 3, color: "#ff5a45", ink: "#1c0710",
    schedule: [
      { time: "20:30", artist: "Delta Sun", stage: "Scena mare" },
      { time: "21:15", artist: "Nova Kane", stage: "Scena 2" },
      { time: "23:00", artist: "Vera Halo", stage: "Scena mare" },
    ],
    games: [
      { brand: "Red Bull", name: "Quizul energiei", prize: "Un Red Bull, de la 18 ani", place: "Standul Red Bull, lângă Scena 2" },
      { brand: "adidas", name: "Ghicește refrenul", prize: "O șapcă adidas", place: "Standul adidas, la intrarea pe plajă" },
    ],
  },
  {
    prefix: "PN", get name() { return tr("Pădurea Neon", "Neon Forest"); }, place: "Poiana Mare", days: 4, color: "#57d9a3", ink: "#062419",
    schedule: [
      { time: "19:45", artist: "Iris Vale", stage: "Scena Stejar" },
      { time: "21:00", artist: "Kolo", stage: "Scena Licurici" },
      { time: "22:30", artist: "Night Orchard", stage: "Scena Stejar" },
    ],
    games: [
      { brand: "Coca-Cola", name: "Quizul pădurii", prize: "O lanternă Coca-Cola", place: "Standul Coca-Cola, lângă camping" },
      { brand: "Red Bull", name: "Cinci întrebări rapide", prize: "Un Red Bull, de la 18 ani", place: "Standul Red Bull, la Scena Licurici" },
    ],
  },
  {
    prefix: "OC", get name() { return tr("Orașul Cântă", "City Sings"); }, place: "Piața Veche", days: 2, color: "#ffc24b", ink: "#241500",
    schedule: [
      { time: "18:30", artist: "Trio Asfalt", stage: "Scena Pieței" },
      { time: "20:00", artist: "Lena Dorn", stage: "Curtea Albă" },
      { time: "21:45", artist: "Banda de Noapte", stage: "Scena Pieței" },
    ],
    games: [
      { brand: "McDonald's", name: "Quizul orașului", prize: "Un Big Mac", place: "Standul McDonald's, colț cu Curtea Albă" },
    ],
  },
];

const names = ["Mara", "Andrei", "Ilinca", "Vlad", "Sonia", "Tudor", "Daria", "Matei", "Anca", "Radu"];
export const labels = ["Neon Fox", "Lucky Panda", "Solar Wolf", "Disco Owl", "Turbo Otter", "Velvet Lynx"];
const access = ["General", "VIP", "Camping"];
const gates = ["A", "B", "C"];

export const DEMO_CODE = "SW-4821";

/** Ce s-a scanat: o brățară (cod simplu sau link cu ?b=) ori linkul unui joc. Orice altceva e un cod străin. */
export function parseScan(text: string): { band: string } | { game: string } | null {
  const raw = text.trim();
  try {
    const url = new URL(raw);
    // Jocul se deschide mereu pe site-ul nostru, oricare ar fi adresa din cod.
    const game = url.pathname.match(/^\/c\/[\w-]+$/);
    if (game) return { game: game[0] };
    const code = url.searchParams.get("b");
    return code ? parseScan(code) : null;
  } catch {
    // nu este un link, deci este codul brățării
  }
  return /^[a-z0-9-]{4,12}$/i.test(raw) ? { band: raw.toUpperCase() } : null;
}

export async function readBand(raw: string): Promise<BandPass> {
  let h = 2166136261;
  for (const c of raw) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const pick = <T,>(list: T[], salt: number) => list[Math.floor(h / salt) % list.length];
  const festival = festivals[0]; // contul de fan are date complete doar pentru primul festival
  const number = 10 + (Math.floor(h / 31) % 90);
  return {
    code: /^[A-Z0-9-]{4,12}$/.test(raw) ? raw : `${festival.prefix}-${1000 + (h % 9000)}`,
    name: pick(names, 3),
    playerLabel: `${pick(labels, 13)} ${number}`,
    access: pick(access, 17),
    get gate() { return `${tr("Poarta", "Gate")} ${pick(gates, 19)}`; },
    team: h % 2 ? "left" : "right",
    day: 1 + (Math.floor(h / 23) % festival.days),
    festival,
  };
}

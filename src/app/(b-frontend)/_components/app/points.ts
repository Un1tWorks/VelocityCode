import { type Artist, artists, demoSeconds, HOLD, makeCode, offerById } from "../api";
import { type Fan, type Order, updateFan } from "./fan-store";

// Un singur portofel: jocurile și misiunile aduc puncte, standurile iau puncte.
// Demo: totul stă pe telefon. Cu serverul conectat, soldul și rezervările se țin acolo.

export const DROP_RUNS = 5;
export const dropPoints = (metres: number) => Math.min(70, Math.round(metres / 100));

/** „12 puncte”, dar „134 de puncte”. */
export const points = (n: number) => (n === 1 ? "1 punct" : `${n} ${n % 100 > 19 || (n > 0 && n % 100 === 0) ? "de " : ""}puncte`);

export const orderState = (o: Order, now: number) => (o.done ? "luat" : now - o.at < HOLD ? "activ" : "expirat");
export const earned = (fan: Fan) => fan.log.reduce((s, e) => s + e.points, 0);
/** O rezervare expirată sau anulată nu mai ține punctele. */
export const balance = (fan: Fan, now: number) => earned(fan) - fan.orders.reduce((s, o) => s + (orderState(o, now) === "expirat" ? 0 : o.price), 0);
/** Fiecare premiu se ia o singură dată pe seară. */
export const taken = (fan: Fan, offer: string, now: number) => fan.orders.find((o) => o.offer === offer && orderState(o, now) !== "expirat");

/** Plătește o cheie o singură dată. La un scor mai bun se adaugă doar diferența. Întoarce cât a intrat. */
export function earn(key: string, text: string, points: number): number {
  let more = 0;
  updateFan((f) => {
    more = Math.max(0, points - f.log.filter((e) => e.key === key).reduce((s, e) => s + e.points, 0));
    return more ? { log: [...f.log, { key, text, points: more, minute: Math.floor(demoSeconds() / 60) }] } : {};
  });
  return more;
}

/** Rezervă premiul și întoarce codul lui sau `null` dacă nu mai ajung punctele. */
export function reserve(offer: string): string | null {
  const { offer: o } = offerById(offer), now = Math.floor(Date.now() / 1000);
  const id = makeCode(offer, now);
  let ok = false;
  updateFan((f) => {
    if (taken(f, offer, now) || balance(f, now) < o.price) return {};
    ok = true;
    return { orders: [{ id, offer, price: o.price, at: now }, ...f.orders] };
  });
  return ok ? id : null;
}
export const cancel = (id: string) => updateFan((f) => ({ orders: f.orders.filter((o) => o.id !== id || o.done) }));
/** În demo apasă fanul. La festival, cine lucrează la stand scanează codul. */
export const pickUp = (id: string) => {
  const now = Math.floor(Date.now() / 1000);
  updateFan((f) => ({ orders: f.orders.map((o) => (o.id === id && orderState(o, now) === "activ" ? { ...o, done: now } : o)) }));
};

/* Locul în public ---------------------------------------------------------- */

/** Cu cât strângi mai multe puncte, cu atât ajungi mai aproape de scenă. Fiecare loc aduce o culoare de mască. */
export const ranks = [
  { name: "La poartă", from: 0, color: "#8f78ff" },
  { name: "Mijlocul mulțimii", from: 80, color: "#2fc6e8" },
  { name: "Primul rând", from: 200, color: "#ff5cc0" },
  { name: "Lângă boxe", from: 360, color: "#ffb03a" },
  { name: "Pe scenă", from: 560, color: "#ff5a45" },
];
export function rankOf(points: number) {
  const i = ranks.filter((r) => points >= r.from).length - 1, next = ranks[i + 1];
  return { i, rank: ranks[i], next, way: next ? (i + (points - ranks[i].from) / (next.from - ranks[i].from)) / (ranks.length - 1) : 1 };
}

/* Misiuni ------------------------------------------------------------------ */

export type Mission = { id: string; text: string; points: number; have: number; need: number; to: string; unit?: string };
export function missionsOf(fan: Fan, next: Artist): Mission[] {
  const did = (what: string) => Number(fan.did.includes(what));
  return [
    { id: "bratara", text: "Activează brățara", points: 30, have: 1, need: 1, to: "#eu" },
    { id: "artisti", text: "Joacă la trei artiști", points: 40, have: artists.filter((x) => fan.results[x.id]).length, need: 3, to: "#jocuri" },
    { id: "adanc", text: "Coboară la 3.000 m în Drop", points: 30, have: fan.drop.best, need: 3000, to: "#drop", unit: " m" },
    { id: "stand", text: "Ridică ceva de la un stand", points: 25, have: fan.orders.filter((o) => o.done).length, need: 1, to: "#standuri" },
    { id: "lumini", text: "Aprinde telefonul odată cu publicul", points: 20, have: did("lumini"), need: 1, to: "#lumini" },
    { id: "selfie", text: "Fă selfie-ul serii", points: 20, have: did("selfie"), need: 1, to: "#selfie" },
    { id: "bis", text: "Votează o piesă pentru bis", points: 15, have: Object.keys(fan.votes).length, need: 1, to: `#artist/${next.id}` },
    { id: "program", text: "Pune trei concerte în programul tău", points: 15, have: fan.saved.length, need: 3, to: "#program" },
  ];
}
export const claimed = (fan: Fan, m: Mission) => fan.log.some((e) => e.key === `misiune-${m.id}`);
export const claim = (m: Mission) => earn(`misiune-${m.id}`, m.text, m.points);

// DATE DEMO: brandurile sunt reale, dar puse doar ca exemplu. Nu sunt parteneri, iar prețurile și stocul sunt inventate.
// Pe server, rezervarea și ridicarea trebuie făcute atomic, ca `issue_reward` și `redeem_reward`.
import type { Art } from "./app/sprites";

export type CanId = "red-bull" | "monster";
/** `cans`: poze cu produsul, în locul desenului din LED-uri. `adult`: se dă doar de la 18 ani. */
export type Offer = { id: string; name: string; note: string; price: number; left: number; art: Art; cans?: CanId[]; adult?: boolean };
export type Stand = { id: string; brand: string; about: string; where: string; a: string; offers: Offer[] };

// Legea 42/2024 interzice energizantele la minori, inclusiv gratis, deci premiile Red Bull sunt de la 18 ani.
export const stands: Stand[] = [
  {
    id: "red-bull", brand: "Red Bull", about: "Energizante reci", where: "În dreapta scenei mari", a: "#5b8dff",
    offers: [
      { id: "doza", name: "Un Red Bull", note: "Rece, de la 18 ani.", price: 40, left: 64, art: "doza", cans: ["red-bull"], adult: true },
      { id: "doze", name: "Două Red Bull", note: "Unul e pentru prietenul care ține locul. De la 18 ani.", price: 70, left: 31, art: "doze", cans: ["red-bull", "red-bull"], adult: true },
      { id: "ochelari", name: "Ochelari Red Bull", note: "Cu LED-uri, bateria ține până dimineața.", price: 160, left: 9, art: "ochelari" },
    ],
  },
  {
    id: "adidas", brand: "adidas", about: "Haine și accesorii", where: "La intrarea pe plajă", a: "#2fc6e8",
    offers: [
      { id: "evantai", name: "Evantai adidas", note: "Se pliază și încape în buzunar.", price: 30, left: 48, art: "evantai" },
      { id: "sapca", name: "Șapcă adidas", note: "Mărime universală.", price: 120, left: 17, art: "sapca" },
      { id: "prosop", name: "Prosop adidas", note: "Un metru pe doi.", price: 220, left: 6, art: "prosop" },
    ],
  },
  {
    id: "mcdonalds", brand: "McDonald's", about: "Mâncare caldă", where: "Lângă Poarta B", a: "#ffc72c",
    offers: [
      { id: "cartofi", name: "Cartofi McDonald's", note: "Porție mică, cu un sos.", price: 50, left: 52, art: "cartofi" },
      { id: "sandvis", name: "Un Big Mac", note: "Cald, la cutie.", price: 90, left: 28, art: "sandvis" },
      { id: "meniu", name: "McMenu pentru doi", note: "Doi burgeri și o porție de cartofi.", price: 170, left: 8, art: "meniu" },
    ],
  },
  {
    // Id-urile vechi rămân, ca rezervările deja făcute pe telefoane să se deschidă.
    id: "coca-cola", brand: "Coca-Cola", about: "Răcoritoare", where: "Barul de pe dig", a: "#ff5147",
    offers: [
      { id: "inghetata", name: "O doză Coca-Cola", note: "Cu sau fără zahăr.", price: 35, left: 40, art: "doza" },
      { id: "limonada", name: "Coca-Cola cu gheață", note: "La pahar, cu lămâie.", price: 45, left: 57, art: "pahar" },
      { id: "lanterna", name: "Lanternă Coca-Cola", note: "Se agață în cort.", price: 140, left: 11, art: "lanterna" },
    ],
  },
  {
    id: "samsung", brand: "Samsung", about: "Baterie pentru telefon", where: "Între dig și scena mare", a: "#8f78ff",
    offers: [
      { id: "incarcare", name: "Încărcare rapidă", note: "30 de minute, în dulap cu cheie.", price: 20, left: 14, art: "incarcare" },
      { id: "baterie", name: "Baterie Samsung", note: "Împrumutată, o aduci până la închidere.", price: 60, left: 12, art: "baterie" },
      { id: "cablu", name: "Cablu Samsung", note: "Rămâne al tău.", price: 80, left: 20, art: "cablu" },
    ],
  },
  {
    id: "mac", brand: "MAC", about: "Machiaj de festival", where: "Lângă camping", a: "#ff5cc0",
    offers: [
      { id: "stelute", name: "Sclipici MAC", note: "Pe obraz, se ia cu apă.", price: 25, left: 70, art: "stelute" },
      { id: "tatuaj", name: "Tatuaj temporar", note: "Ține cam trei zile.", price: 30, left: 45, art: "tatuaj" },
      { id: "coroana", name: "Coroană luminoasă", note: "Se vede din ultimul rând.", price: 110, left: 10, art: "coroana" },
    ],
  },
];
export const standOf = (brand: string) => stands.find((s) => s.brand === brand) ?? stands[0];

// Bătălia brandurilor: sponsorul concertului, față în față cu un rival din aceeași categorie.
export type Fighter = { name: string; art: Art; color: string; can?: CanId };
export type Battle = { brand: string; left: Fighter; right: Fighter };
const battles: Battle[] = [
  { brand: "Red Bull", left: { name: "Red Bull", art: "doza", color: "#5b8dff", can: "red-bull" }, right: { name: "Monster", art: "doza", color: "#86d936", can: "monster" } },
  { brand: "adidas", left: { name: "adidas", art: "sapca", color: "#2fc6e8" }, right: { name: "Nike", art: "sapca", color: "#ff8a3c" } },
  { brand: "McDonald's", left: { name: "McDonald's", art: "cartofi", color: "#ffc72c" }, right: { name: "Burger King", art: "sandvis", color: "#ff7a4d" } },
  { brand: "Coca-Cola", left: { name: "Coca-Cola", art: "doza", color: "#ff5147" }, right: { name: "Pepsi", art: "doza", color: "#4f9bff" } },
];
export const battleOf = (brand: string) => battles.find((b) => b.brand === brand) ?? battles[0];

export const standById = (id?: string) => stands.find((s) => s.id === id);
export const offerById = (id: string) => {
  const stand = stands.find((s) => s.offers.some((o) => o.id === id))!;
  return { stand, offer: stand.offers.find((o) => o.id === id)! };
};

/** Cât ține standul un premiu rezervat, în secunde. */
export const HOLD = 20 * 60;

// Codul demo spune singur ce premiu e și când a fost rezervat, ca standul să-l recunoască de pe alt telefon.
// Cu serverul conectat, codul devine un șir fără înțeles, iar astea se citesc din baza de date.
const DAYS = 36 ** 3;
const all = stands.flatMap((s) => s.offers.map((offer) => ({ offer, stand: s })));
const digit = (n: number) => n.toString(36).toUpperCase();
const check = (text: string) => digit([...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 36, 7));

export function makeCode(offerId: string, now: number) {
  const at = all.findIndex((x) => x.offer.id === offerId);
  const brand = all[at].stand.brand.normalize("NFD").replace(/[^a-z]/gi, "").slice(0, 5).toUpperCase();
  const code = `DEMO-${brand}-${digit(at)}${digit(Math.floor(now / 60) % DAYS).padStart(3, "0")}${digit(Math.floor(Math.random() * 36))}`;
  return code + check(code);
}

export function readCode(code: string, now: number): { title: string; late: boolean; adult?: boolean } | null {
  const found = /^DEMO-[A-Z]{1,5}-([0-9A-Z])([0-9A-Z]{3})[0-9A-Z]{2}$/.exec(code), prize = found && all[parseInt(found[1], 36)];
  if (!prize || check(code.slice(0, -1)) !== code.at(-1)) return null;
  const age = (Math.floor(now / 60) - parseInt(found[2], 36) + DAYS) % DAYS;
  return { title: prize.offer.name, adult: prize.offer.adult, late: age > HOLD / 60 && age < DAYS - 10 }; // ceasurile a două telefoane pot diferi puțin
}

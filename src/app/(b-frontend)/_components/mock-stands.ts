// DATE DEMO: brandurile sunt reale, dar puse doar ca exemplu. Nu sunt parteneri, iar prețurile și stocul sunt inventate.
// Pe server, rezervarea și ridicarea trebuie făcute atomic, ca `issue_reward` și `redeem_reward`.
import type { Art } from "./app/sprites";
import { tr } from "./i18n";

export type CanId = "red-bull" | "monster";
/** `cans`: poze cu produsul, în locul desenului din LED-uri. `adult`: se dă doar de la 18 ani. */
export type Offer = { id: string; name: string; note: string; price: number; left: number; art: Art; cans?: CanId[]; adult?: boolean };
export type Stand = { id: string; brand: string; about: string; where: string; a: string; offers: Offer[] };

// Legea 42/2024 interzice energizantele la minori, inclusiv gratis, deci premiile Red Bull sunt de la 18 ani.
export const stands: Stand[] = [
  {
    id: "red-bull", brand: "Red Bull", get about() { return tr("Energizante reci", "Cold energy drinks"); }, get where() { return tr("În dreapta scenei mari", "Right of the main stage"); }, a: "#5b8dff",
    offers: [
      { id: "doza", get name() { return tr("Un Red Bull", "A Red Bull"); }, get note() { return tr("Rece, de la 18 ani.", "Cold, 18+ only."); }, price: 40, left: 64, art: "doza", cans: ["red-bull"], adult: true },
      { id: "doze", get name() { return tr("Două Red Bull", "Two Red Bulls"); }, get note() { return tr("Unul e pentru prietenul care ține locul. De la 18 ani.", "One is for the friend saving your spot. 18+ only."); }, price: 70, left: 31, art: "doze", cans: ["red-bull", "red-bull"], adult: true },
      { id: "ochelari", get name() { return tr("Ochelari Red Bull", "Red Bull glasses"); }, get note() { return tr("Cu LED-uri, bateria ține până dimineața.", "With LEDs, the battery lasts until morning."); }, price: 160, left: 9, art: "ochelari" },
    ],
  },
  {
    id: "adidas", brand: "adidas", get about() { return tr("Haine și accesorii", "Clothes and accessories"); }, get where() { return tr("La intrarea pe plajă", "At the beach entrance"); }, a: "#2fc6e8",
    offers: [
      { id: "evantai", get name() { return tr("Evantai adidas", "adidas fan"); }, get note() { return tr("Se pliază și încape în buzunar.", "It folds up and fits in your pocket."); }, price: 30, left: 48, art: "evantai" },
      { id: "sapca", get name() { return tr("Șapcă adidas", "adidas cap"); }, get note() { return tr("Mărime universală.", "One size fits all."); }, price: 120, left: 17, art: "sapca" },
      { id: "prosop", get name() { return tr("Prosop adidas", "adidas towel"); }, get note() { return tr("Un metru pe doi.", "One metre by two."); }, price: 220, left: 6, art: "prosop" },
    ],
  },
  {
    id: "mcdonalds", brand: "McDonald's", get about() { return tr("Mâncare caldă", "Hot food"); }, get where() { return tr("Lângă Poarta B", "Next to Gate B"); }, a: "#ffc72c",
    offers: [
      { id: "cartofi", get name() { return tr("Cartofi McDonald's", "McDonald's fries"); }, get note() { return tr("Porție mică, cu un sos.", "Small portion, with one sauce."); }, price: 50, left: 52, art: "cartofi" },
      { id: "sandvis", get name() { return tr("Un Big Mac", "A Big Mac"); }, get note() { return tr("Cald, la cutie.", "Hot, in the box."); }, price: 90, left: 28, art: "sandvis" },
      { id: "meniu", get name() { return tr("McMenu pentru doi", "McMenu for two"); }, get note() { return tr("Doi burgeri și o porție de cartofi.", "Two burgers and a portion of fries."); }, price: 170, left: 8, art: "meniu" },
    ],
  },
  {
    // Id-urile vechi rămân, ca rezervările deja făcute pe telefoane să se deschidă.
    id: "coca-cola", brand: "Coca-Cola", get about() { return tr("Răcoritoare", "Soft drinks"); }, get where() { return tr("Barul de pe dig", "The bar on the pier"); }, a: "#ff5147",
    offers: [
      { id: "inghetata", get name() { return tr("O doză Coca-Cola", "A can of Coca-Cola"); }, get note() { return tr("Cu sau fără zahăr.", "With or without sugar."); }, price: 35, left: 40, art: "doza" },
      { id: "limonada", get name() { return tr("Coca-Cola cu gheață", "Coca-Cola with ice"); }, get note() { return tr("La pahar, cu lămâie.", "In a cup, with lemon."); }, price: 45, left: 57, art: "pahar" },
      { id: "lanterna", get name() { return tr("Lanternă Coca-Cola", "Coca-Cola lantern"); }, get note() { return tr("Se agață în cort.", "Hang it in your tent."); }, price: 140, left: 11, art: "lanterna" },
    ],
  },
  {
    id: "samsung", brand: "Samsung", get about() { return tr("Baterie pentru telefon", "Phone battery"); }, get where() { return tr("Între dig și scena mare", "Between the pier and the main stage"); }, a: "#8f78ff",
    offers: [
      { id: "incarcare", get name() { return tr("Încărcare rapidă", "Fast charging"); }, get note() { return tr("30 de minute, în dulap cu cheie.", "30 minutes, in a locker."); }, price: 20, left: 14, art: "incarcare" },
      { id: "baterie", get name() { return tr("Baterie Samsung", "Samsung battery"); }, get note() { return tr("Împrumutată, o aduci până la închidere.", "On loan, bring it back before closing."); }, price: 60, left: 12, art: "baterie" },
      { id: "cablu", get name() { return tr("Cablu Samsung", "Samsung cable"); }, get note() { return tr("Rămâne al tău.", "Yours to keep."); }, price: 80, left: 20, art: "cablu" },
    ],
  },
  {
    id: "mac", brand: "MAC", get about() { return tr("Machiaj de festival", "Festival make-up"); }, get where() { return tr("Lângă camping", "Next to the campsite"); }, a: "#ff5cc0",
    offers: [
      { id: "stelute", get name() { return tr("Sclipici MAC", "MAC glitter"); }, get note() { return tr("Pe obraz, se ia cu apă.", "For your cheeks, washes off with water."); }, price: 25, left: 70, art: "stelute" },
      { id: "tatuaj", get name() { return tr("Tatuaj temporar", "Temporary tattoo"); }, get note() { return tr("Ține cam trei zile.", "Lasts about three days."); }, price: 30, left: 45, art: "tatuaj" },
      { id: "coroana", get name() { return tr("Coroană luminoasă", "Light-up crown"); }, get note() { return tr("Se vede din ultimul rând.", "You can see it from the back row."); }, price: 110, left: 10, art: "coroana" },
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

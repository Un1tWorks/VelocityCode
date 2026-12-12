// Limba site-ului. Fiecare text stă lângă perechea lui: tr("română", "english").
// Serverul desenează mereu în română; <LangRoot> pune limba aleasă imediat ce pornește pagina și redesenează tot.
export type Lang = "ro" | "en";
export const LANG_KEY = "bopit.lang";

let lang: Lang = "ro";
const listeners = new Set<() => void>();

export const tr = <T,>(ro: T, en: T): T => (lang === "en" ? en : ro);
export const locale = () => tr("ro-RO", "en-GB");
export const getLang = () => lang;

export function setLang(next: Lang) {
  try { localStorage.setItem(LANG_KEY, next); } catch {}
  if (next === lang) return;
  lang = next;
  listeners.forEach((l) => l());
}

/** `?lang=en` din adresă câștigă, apoi ce s-a ales ultima dată pe telefon. */
export function savedLang(): Lang {
  const asked = new URLSearchParams(location.search).get("lang");
  if (asked === "ro" || asked === "en") return asked;
  try { return localStorage.getItem(LANG_KEY) === "en" ? "en" : "ro"; } catch { return "ro"; }
}

export function onLang(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

"use client";

import { usePathname } from "next/navigation";
import { Fragment, useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { getLang, type Lang, onLang, savedLang, setLang, tr } from "./i18n";
import "./lang.css";

// Titlurile vin de pe server în română. Cheia e titlul din `metadata` al fiecărei pagini.
const titles: Record<string, string> = {
  "Aplicația BOP-IT!": "The BOP-IT! app",
  "Joacă și ia premiul, BOP-IT!": "Play and get your prize, BOP-IT!",
  "Campanie nouă, BOP-IT!": "New campaign, BOP-IT!",
  "Cifrele campaniei, BOP-IT!": "Campaign numbers, BOP-IT!",
  "Validare la stand, BOP-IT!": "Booth validation, BOP-IT!",
  "Ecranul de scenă, BOP-IT!": "Stage screen, BOP-IT!",
};

const useLang = () => useSyncExternalStore(onLang, getLang, () => "ro" as const);

/** Serverul desenează în română. Aici se pune limba aleasă, iar `key` redesenează toată pagina cu textele noi. */
export function LangRoot({ children }: { children: React.ReactNode }) {
  const lang = useLang();
  const path = usePathname();

  useLayoutEffect(() => {
    setLang(savedLang());
    document.getElementById("lang-wait")?.remove();
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    const rename = () => {
      const pair = Object.entries(titles).find((x) => x.includes(document.title));
      if (pair && document.title !== tr(...pair)) document.title = tr(...pair);
    };
    rename();
    // Next.js poate pune titlul în pagină abia după ce a pornit.
    const late = new MutationObserver(rename);
    late.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => late.disconnect();
  }, [lang, path]);

  return <Fragment key={lang}>{children}</Fragment>;
}

let pressed = false; // după redesenare, focusul se întoarce pe butonul apăsat
function change(next: Lang) {
  pressed = true;
  // O adresă cu ?lang= ar câștiga la reîncărcare în fața alegerii de acum.
  const url = new URL(location.href);
  if (url.searchParams.has("lang")) { url.searchParams.delete("lang"); history.replaceState(history.state, "", url); }
  setLang(next);
}
function refocus(el: HTMLButtonElement | null) {
  if (!el || !pressed) return;
  pressed = false;
  el.focus({ preventScroll: true });
}

/** Arată limba în care se schimbă pagina, nu pe cea de acum. `full` scrie numele ei întreg. */
export function LangSwitch({ className = "lang-switch", full }: { className?: string; full?: boolean }) {
  const next: Lang = tr<Lang>("en", "ro");
  return (
    <button
      type="button" className={className} lang={next}
      aria-label={tr("Switch to English", "Schimbă în română")}
      ref={refocus} onClick={() => change(next)}
    >
      {full ? tr("English", "Română") : next.toUpperCase()}
    </button>
  );
}

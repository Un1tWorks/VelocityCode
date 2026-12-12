"use client";

import { useEffect, useState } from "react";
import home from "./screens/acasa.webp";
import homeEn from "./screens/acasa-en.webp";
import code from "./screens/cod.webp";
import codeEn from "./screens/cod-en.webp";
import play from "./screens/joaca.webp";
import playEn from "./screens/joaca-en.webp";
import program from "./screens/program.webp";
import programEn from "./screens/program-en.webp";
import stands from "./screens/standuri.webp";
import standsEn from "./screens/standuri-en.webp";
import { tr } from "../i18n";

// Capturi reale din /app, cu date demo (390 × 819, cu 44 px liberi sus pentru bara telefonului).
// Fiecare ecran are câte o captură pe limbă. Când se schimbă aplicația, se refac și ele.
const SCREENS = [
  { ro: home.src, en: homeEn.src, time: "20:59", ms: 4200 },
  { ro: program.src, en: programEn.src, time: "20:59", ms: 3600 },
  { ro: play.src, en: playEn.src, time: "21:00", ms: 3600 },
  { ro: stands.src, en: standsEn.src, time: "21:01", ms: 3600 },
  { ro: code.src, en: codeEn.src, time: "21:01", ms: 4200 },
];

export function PhoneApp() {
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setAt((s) => (s + 1) % SCREENS.length), SCREENS[at].ms);
    return () => clearTimeout(id);
  }, [at]);

  return (
    <div className="app" role="img" aria-label={tr("Aplicația BOP-IT! pe telefon: artistul care urmează, programul, jocul Drop, standurile și codul de premiu", "The BOP-IT! app on a phone: the next artist, the line-up, the Drop game, the booths and the prize code")}>
      <div aria-hidden="true" className="app-in">
        {SCREENS.map((s, i) => <img key={s.ro} className="screen" data-state={i === at ? "on" : i < at ? "past" : "next"} src={tr(s.ro, s.en)} width={640} height={1344} alt="" />)}
        <div className="app-status"><span>{SCREENS[at].time}</span><span className="island" /><span>5G</span></div>
      </div>
    </div>
  );
}

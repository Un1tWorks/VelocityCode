"use client";

import { useEffect, useState } from "react";
import home from "./screens/acasa.webp";
import code from "./screens/cod.webp";
import play from "./screens/joaca.webp";
import program from "./screens/program.webp";
import stands from "./screens/standuri.webp";

// Capturi reale din /app, cu date demo (390 × 819, cu 44 px liberi sus pentru bara telefonului).
// Când se schimbă aplicația, se refac și ele.
const SCREENS = [
  { src: home.src, time: "20:59", ms: 4200 },
  { src: program.src, time: "20:59", ms: 3600 },
  { src: play.src, time: "21:00", ms: 3600 },
  { src: stands.src, time: "21:01", ms: 3600 },
  { src: code.src, time: "21:01", ms: 4200 },
];

export function PhoneApp() {
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setAt((s) => (s + 1) % SCREENS.length), SCREENS[at].ms);
    return () => clearTimeout(id);
  }, [at]);

  return (
    <div className="app" role="img" aria-label="Aplicația BOP-IT! pe telefon: artistul care urmează, programul, jocul Drop, standurile și codul de premiu">
      <div aria-hidden="true" className="app-in">
        {SCREENS.map((s, i) => <img key={s.src} className="screen" data-state={i === at ? "on" : i < at ? "past" : "next"} src={s.src} width={640} height={1344} alt="" />)}
        <div className="app-status"><span>{SCREENS[at].time}</span><span className="island" /><span>5G</span></div>
      </div>
    </div>
  );
}

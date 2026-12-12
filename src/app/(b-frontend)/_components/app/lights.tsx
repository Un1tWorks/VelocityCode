"use client";

import { useEffect, useRef, useState } from "react";
import type { Team } from "@/lib/types";
import type { Artist } from "../api";
import { clock, markDone } from "./fan-store";
import { audience, Led, type Light, rgb } from "./led";
import { Icon, inLight } from "./visuals";
import { tr } from "../i18n";

const mix = (a: Light, b: Light, k: number) => a.map((v, i) => v + (b[i] - v) * k) as Light;
const css = (l: Light) => `rgb(${l.map((v) => Math.round(v * 255)).join(" ")})`;
const DARK = rgb("#0b0912");
const scenes = () => tr(["Val", "Pe jumătăți", "Litere"], ["Wave", "Half and half", "Letters"]);
const sceneAt = (t: number) => Math.floor(t / 12) % scenes().length;

/**
 * Culoarea unui telefon la o anumită secundă. Depinde doar de ceas și de locul în public,
 * deci toate telefoanele sunt sincronizate fără server. Lumina se schimbă cel mult o dată
 * pe secundă, mult sub pragul de trei pe secundă la care apar riscuri de epilepsie.
 */
function light(t: number, x: number, a: Light, b: Light) {
  const scene = sceneAt(t);
  if (scene === 0) return mix(a, b, 0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 3 - x * 1.2)));
  if (scene === 1) {
    const k = Math.min(1, Math.max(0, 0.5 + 2 * Math.sin((2 * Math.PI * t) / 4)));
    return mix(DARK, b, x < 0.5 ? k : 1 - k);
  }
  return a;
}
const letterAt = (t: number, name: string) => {
  const letters = name.toUpperCase().replace(/ /g, "");
  return sceneAt(t) === 2 ? letters[Math.floor(t) % letters.length] : "";
};

/** Publicul din fundal, pe același ceas ca telefoanele. */
const show = (artist: Artist) => {
  const a = rgb(artist.a), b = rgb(artist.b);
  return audience((x) => light(Date.now() / 1000, x, a, b), 0.36);
};

export function Lights({ artist, team }: { artist: Artist; team: Team }) {
  const [on, setOn] = useState(false);
  const [scene, setScene] = useState(0);
  const screen = useRef<HTMLButtonElement>(null);
  const letter = useRef<HTMLSpanElement>(null);

  // Telefonul din imagine arată exact ce va arăta și telefonul tău.
  useEffect(() => {
    const a = rgb(artist.a), b = rgb(artist.b), x = team === "left" ? 0.25 : 0.75;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const t = Date.now() / 1000, text = letterAt(t, artist.name);
      screen.current?.style.setProperty("--light", css(light(t, x, a, b)));
      if (letter.current && letter.current.textContent !== text) letter.current.textContent = text;
    };
    draw();
    const clock = setInterval(() => setScene(sceneAt(Date.now() / 1000)), 300);
    return () => { cancelAnimationFrame(frame); clearInterval(clock); };
  }, [artist, team, on]);

  // Ecranul nu se stinge cât timp telefonul luminează.
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | undefined, gone = false;
    navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    return () => { gone = true; void lock?.release(); if (document.fullscreenElement) void document.exitFullscreen(); };
  }, [on]);

  if (on) {
    return (
      <button ref={screen} type="button" className="beam" data-side={team} onClick={() => setOn(false)} aria-label={tr("Oprește lumina", "Turn off the light")}>
        <span ref={letter} aria-hidden="true" /><small>{tr("Ridică telefonul. Apasă ca să oprești.", "Hold up your phone. Tap to stop.")}</small>
      </button>
    );
  }
  return (
    <main className="fan lights" data-side={team} style={inLight(artist)}>
      <Led paint={show(artist)} cols={52} live />
      <a href="#" className="round" aria-label={tr("Înapoi acasă", "Back home")}><Icon name="back" /></a>
      <h1>{tr("Tot publicul, o singură lumină", "The whole crowd, one light")}</h1>
      <ol aria-label={tr("Ce urmează pe ecran", "What's next on the screen")}>{scenes().map((s, i) => <li key={s} aria-current={i === scene ? "step" : undefined}>{s}</li>)}</ol>
      <div className="lights-you">
        <button ref={screen} type="button" className="lights-phone" onClick={() => { document.documentElement.requestFullscreen?.().catch(() => {}); setOn(true); markDone("lumini"); }}>
          <span ref={letter} aria-hidden="true" /><b>{tr("Aprinde telefonul", "Light up your phone")}</b>
        </button>
        <div>
          <h2>{tr("Ești în ", "You're on the ")}{team === "left" ? tr("stânga", "left") : tr("dreapta", "right")}{tr(" scenei", " of the stage")}</h2>
          <p>{tr("Culorile sunt pentru ", "The colours are for ")}{artist.name}{tr(", la ", ", at ")}{clock(artist.start)}.</p>
          <p>{tr("Pune luminozitatea la maximum. Nu sunt flash-uri rapide.", "Turn your brightness all the way up. There are no fast flashes.")}</p>
        </div>
      </div>
    </main>
  );
}

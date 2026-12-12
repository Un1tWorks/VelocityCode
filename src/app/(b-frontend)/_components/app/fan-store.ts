"use client";

import { useSyncExternalStore } from "react";
import type { Team } from "@/lib/types";
import { demoSeconds, type GameResult } from "../api";
import { tr } from "../i18n";

/** Adâncimile sunt în metri. `total` deblochează globurile, `seen` ține minte cerințele deja jucate. */
export type DropSave = { best: number; endless: number; total: number; rating: number; seen: number[]; ball: string; mute: boolean };

/** O linie din istoricul de puncte. Aceeași cheie nu se plătește de două ori. */
export type Entry = { key: string; text: string; points: number; minute: number };
/** Un premiu rezervat la un stand. `at` și `done` sunt în secunde. */
export type Order = { id: string; offer: string; price: number; at: number; done?: number };

/** Ce ține minte telefonul fanului. */
export type Fan = {
  saved: string[];
  results: Record<string, GameResult>;
  votes: Record<string, string>;
  /** Produsul ales în bătălia fiecărui sponsor. */
  sides: Record<string, Team>;
  drop: DropSave;
  log: Entry[];
  orders: Order[];
  /** Ce a făcut în show și nu se vede din restul datelor: lumini, selfie. */
  did: string[];
  /** Culoarea măștii. */
  look: number;
};

const KEY = "bopit.fan";
const empty: Fan = { saved: [], results: {}, votes: {}, sides: {}, log: [], orders: [], did: [], look: 0, drop: { best: 0, endless: 0, total: 0, rating: 1000, seen: [], ball: "disco", mute: false } };
const listeners = new Set<() => void>();
let fan: Fan | null = null;

function read(): Fan {
  if (!fan) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Fan>;
      fan = { ...empty, ...saved };
      // Cine a jucat înainte să existe portofelul își păstrează punctele.
      if (!saved.log) fan.log = Object.entries(fan.results).map(([id, r]) => ({ key: `joc-${id}`, text: tr("Joc cu un artist", "Game with an artist"), points: r.score, minute: 20 * 60 + 57 }));
    } catch {
      fan = empty;
    }
  }
  return fan;
}

export function updateFan(change: (f: Fan) => Partial<Fan>) {
  fan = { ...read(), ...change(read()) };
  try {
    localStorage.setItem(KEY, JSON.stringify(fan));
  } catch {}
  listeners.forEach((l) => l());
}

export const updateDrop = (change: (d: DropSave) => Partial<DropSave>) => updateFan((f) => ({ drop: { ...f.drop, ...change(f.drop) } }));
export const resetFan = () => updateFan(() => empty);
export const markDone = (what: string) => updateFan((f) => (f.did.includes(what) ? {} : { did: [...f.did, what] }));
export const toggleSaved = (id: string) =>
  updateFan((f) => ({ saved: f.saved.includes(id) ? f.saved.filter((x) => x !== id) : [...f.saved, id] }));

// Standul validează codul în altă filă: aplicația recitește telefonul.
if (typeof window !== "undefined") {
  addEventListener("storage", (e) => {
    if (e.key !== KEY && e.key !== null) return;
    fan = null;
    listeners.forEach((l) => l());
  });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
export const useFan = () => useSyncExternalStore(subscribe, read, () => empty);

// Ora festivalului, din secundă în secundă.
function tick(l: () => void) {
  const t = setInterval(l, 1000);
  return () => clearInterval(t);
}
export const useNow = () => useSyncExternalStore(tick, demoSeconds, () => 0);

/** Ceasul telefonului, în secunde. Ora demo se repetă la 15 minute, deci nu poate ține o rezervare. */
export const useSeconds = () => useSyncExternalStore(tick, () => Math.floor(Date.now() / 1000), () => 0);

// Ecranul curent stă în adresă (#program, #artist/nova-kane), ca butonul Înapoi al telefonului să meargă.
function onHash(l: () => void) {
  addEventListener("hashchange", l);
  return () => removeEventListener("hashchange", l);
}
export const useHash = () => useSyncExternalStore(onHash, () => location.hash.slice(1), () => "");

export const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

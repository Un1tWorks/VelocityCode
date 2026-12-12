"use client";

import { useSyncExternalStore } from "react";

// Brățara citită rămâne pe telefon, ca aplicația să se deschidă direct pe profil.
const KEY = "stageplay.band";
const listeners = new Set<() => void>();
let memory: string | null = null;

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return memory; // stocare blocată: ține minte doar cât e deschisă pagina
  }
}

export function saveBand(code: string | null) {
  memory = code;
  try {
    if (code) localStorage.setItem(KEY, code);
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** `undefined` până când pagina știe ce e salvat pe telefon. */
export function useBand(): string | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

"use client";

import { useSyncExternalStore } from "react";
import { locale } from "../i18n";

// PIN-ul stă doar cât e deschisă fila. Lista e jurnalul acestui telefon, nu totalul campaniei.

export type Check = { token: string; title: string; at: number };

const PIN = "bopit.booth.pin", LOG = "bopit.booth.log", NIGHT = 12 * 3600_000;
const none: Check[] = [];
const listeners = new Set<() => void>();
let pin: string | null | undefined, log: Check[] | undefined;

const tell = () => listeners.forEach((l) => l());
function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

function readPin() {
  if (pin === undefined) { try { pin = sessionStorage.getItem(PIN); } catch { pin = null; } }
  return pin;
}
export function savePin(value: string | null) {
  pin = value;
  try { if (value) sessionStorage.setItem(PIN, value); else sessionStorage.removeItem(PIN); } catch {}
  tell();
}
/** `undefined` până când pagina știe ce e salvat. */
export const usePin = () => useSyncExternalStore(subscribe, readPin, () => undefined);

function readLog() {
  if (!log) {
    try { log = (JSON.parse(localStorage.getItem(LOG) ?? "[]") as Check[]).filter((c) => Date.now() - c.at < NIGHT); } catch { log = none; }
  }
  return log;
}
function writeLog(next: Check[]) {
  log = next;
  try { localStorage.setItem(LOG, JSON.stringify(next)); } catch {}
  tell();
}
export const addCheck = (token: string, title: string) => writeLog([{ token, title, at: Date.now() }, ...readLog()].slice(0, 500));
export const clearChecks = () => writeLog(none);
export const findCheck = (token: string) => readLog().find((c) => c.token === token);
export const useChecks = () => useSyncExternalStore(subscribe, readLog, () => none);

export const hour = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });

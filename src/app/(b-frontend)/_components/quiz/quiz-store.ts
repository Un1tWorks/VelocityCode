"use client";

import { useSyncExternalStore } from "react";
import type { JoinCampaignResult, PublicCampaign, SubmitGameResult } from "@/lib/types";

// Tot ce s-a întâmplat pe telefon, pe campanie. Ecranul curent se deduce de aici, deci o reîncărcare continuă de unde era.
export type Game = { campaign?: PublicCampaign; join?: JoinCampaignResult; answers: Record<string, number>; result?: SubmitGameResult };

const DEVICE = "bopit.device", key = (id: string) => `bopit.c.${id}`;
const none: Game = { answers: {} };
const games = new Map<string, Game>();
const listeners = new Set<() => void>();
let device = "";

/** Codul telefonului, făcut o singură dată. `randomUUID` lipsește pe paginile fără HTTPS. */
export function deviceId() {
  if (device) return device;
  try { device = localStorage.getItem(DEVICE) ?? ""; } catch {}
  if (!device) {
    device = crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
    try { localStorage.setItem(DEVICE, device); } catch {}
  }
  return device;
}

export function readGame(id: string): Game {
  let game = games.get(id);
  if (!game) {
    try { game = { ...none, ...JSON.parse(localStorage.getItem(key(id)) ?? "{}") } as Game; } catch { game = none; }
    games.set(id, game);
  }
  return game;
}
export function saveGame(id: string, change: Partial<Game>) {
  const game = { ...readGame(id), ...change };
  games.set(id, game);
  try { localStorage.setItem(key(id), JSON.stringify(game)); } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
/** `undefined` până când pagina știe ce e salvat pe telefon. */
export const useGame = (id: string) => useSyncExternalStore(subscribe, () => readGame(id), () => undefined);

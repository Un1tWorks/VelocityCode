"use client";

import { useSyncExternalStore } from "react";
import type { CampaignDraft, CreateCampaignResult } from "@/lib/types";

export type Brief = {
  eventId: string; sponsorId: string; artist: string; objective: string; reward: string;
  stock: string; adult: boolean; facts: string;
};
export type State = {
  step: "brief" | "draft" | "live";
  brief: Brief;
  draft: CampaignDraft | null;
  price: string;
  /** Creată pe server, dar poate încă nepornită: o nouă încercare nu o creează a doua oară. */
  created: CreateCampaignResult | null;
};

export const empty: State = {
  step: "brief",
  brief: { eventId: "", sponsorId: "", artist: "", objective: "", reward: "", stock: "", adult: false, facts: "" },
  draft: null, price: "", created: null,
};

// Ce a scris organizatorul rămâne și după un refresh.
const KEY = "bopit.organizer";
const listeners = new Set<() => void>();
let state: State | null = null;

export function readOrganizer(): State {
  if (!state) {
    try {
      state = { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") } as State;
    } catch {
      state = empty;
    }
  }
  return state;
}

export function update(patch: Partial<State>) {
  state = { ...readOrganizer(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

/** Orice modificare cere o campanie nouă pe server. */
export const setBrief = (patch: Partial<Brief>) => update({ brief: { ...readOrganizer().brief, ...patch }, created: null });
export const setDraft = (patch: Partial<CampaignDraft>) => {
  const { draft } = readOrganizer();
  if (draft) update({ draft: { ...draft, ...patch }, created: null });
};

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** `null` până când pagina știe ce e salvat. */
export const useOrganizer = () => useSyncExternalStore<State | null>(subscribe, readOrganizer, () => null);

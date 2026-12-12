"use client";

import { useCallback, useEffect, useState } from "react";
import type { OrganizerOptions } from "@/lib/types";
import { getOrganizerOptions, IS_DEMO } from "../api";
import { Logo } from "../logo";
import { BriefStep } from "./brief";
import { DraftStep } from "./draft";
import { LiveStep } from "./live";
import { useOrganizer } from "./store";
import "../brand.css";
import "./organizer.css";

export function Organizer() {
  const state = useOrganizer();
  const [options, setOptions] = useState<OrganizerOptions | "error" | null>(null);

  const load = useCallback(() => {
    getOrganizerOptions().then((o) => setOptions(o.events.length && o.sponsors.length ? o : "error"), () => setOptions("error"));
  }, []);
  useEffect(load, [load]);

  const step = state?.step;
  useEffect(() => { if (step) scrollTo(0, 0); }, [step]);

  let body;
  if (!state || !options) body = <p className="org-wait">Se încarcă…</p>;
  else if (options === "error") {
    body = (
      <div className="org-wait" role="alert">
        <p>Nu am putut încărca festivalurile și sponsorii.</p>
        <button type="button" className="org-btn" onClick={() => { setOptions(null); load(); }}>Încearcă din nou</button>
      </div>
    );
  } else if (state.step === "live" && state.created && state.draft) {
    body = <LiveStep id={state.created.campaignId} name={state.draft.name} joinUrl={state.created.joinUrl} />;
  } else if (state.step === "draft" && state.draft) {
    body = <DraftStep state={state} draft={state.draft} sponsorName={options.sponsors.find((s) => s.id === state.brief.sponsorId)?.name ?? ""} />;
  } else body = <BriefStep brief={state.brief} options={options} hasDraft={!!state.draft} />;

  return (
    <div className="org" data-step={step ?? "brief"}>
      <header className="org-top">
        {/* Încărcare completă, ca pe home scroll-ul și intro-ul să pornească de la zero. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" aria-label="BOP-IT!, pagina principală"><Logo /></a>
        <span>Organizator{IS_DEMO && ", demo"}</span>
      </header>
      <main>{body}</main>
    </div>
  );
}

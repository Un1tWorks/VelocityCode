"use client";

import { useCallback, useEffect, useState } from "react";
import type { OrganizerOptions } from "@/lib/types";
import { getOrganizerOptions, isDemo } from "../api";
import { Logo } from "../logo";
import { BriefStep } from "./brief";
import { DraftStep } from "./draft";
import { LiveStep } from "./live";
import { empty, readOrganizer, update, useOrganizer } from "./store";
import { tr } from "../i18n";
import { LangSwitch } from "../lang-root";
import "../brand.css";
import "./organizer.css";

export function Organizer() {
  const state = useOrganizer();
  const [options, setOptions] = useState<OrganizerOptions | "error" | null>(null);

  const load = useCallback((demo: boolean) => {
    getOrganizerOptions(demo).then((o) => {
      if (!o.events.length || !o.sponsors.length) return setOptions("error");
      // O ciornă de probă nu se poate porni pe server, iar una de pe server nu merge în probă.
      const { step, draft, brief } = readOrganizer();
      if (step !== "live" && draft && isDemo(brief.eventId) !== demo) update({ ...empty, brief: { ...brief, eventId: "", sponsorId: "" } });
      setOptions(o);
    }, () => setOptions("error"));
  }, []);
  useEffect(() => load(false), [load]);

  const step = state?.step;
  const demo = step === "live" && state?.created ? isDemo(state.created.campaignId) : Boolean(options && options !== "error" && isDemo(options.events[0].id));
  useEffect(() => { if (step) scrollTo(0, 0); }, [step]);

  let body;
  if (!state) body = null;
  else if (state.step === "live" && state.created && state.draft) {
    body = <LiveStep id={state.created.campaignId} name={state.draft.name} joinUrl={state.created.joinUrl} />;
  } else if (!options) body = <p className="org-wait">{tr("Se încarcă…", "Loading…")}</p>;
  else if (options === "error") {
    body = (
      <div className="org-wait" role="alert">
        <p>{tr("Serverul nu răspunde, deci nu putem porni o campanie adevărată acum.", "The server isn't responding, so we can't start a real campaign right now.")}</p>
        <button type="button" className="org-btn" onClick={() => { setOptions(null); load(false); }}>{tr("Încearcă din nou", "Try again")}</button>
        <p><button type="button" className="org-link" onClick={() => { setOptions(null); load(true); }}>{tr("Fă o campanie de probă, doar în acest browser", "Make a practice campaign, in this browser only")}</button></p>
      </div>
    );
  } else if (state.step === "draft" && state.draft) {
    body = <DraftStep state={state} draft={state.draft} sponsorName={options.sponsors.find((s) => s.id === state.brief.sponsorId)?.name ?? ""} />;
  } else body = <BriefStep brief={state.brief} options={options} hasDraft={!!state.draft} />;

  return (
    <div className="org" data-step={step ?? "brief"}>
      <header className="org-top">
        {/* Încărcare completă, ca pe home scroll-ul și intro-ul să pornească de la zero. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" aria-label={tr("BOP-IT!, pagina principală", "BOP-IT!, home page")}><Logo /></a>
        <span>{tr("Organizator", "Organizer")}{demo && ", demo"}</span>
        <LangSwitch />
      </header>
      <main>{body}</main>
    </div>
  );
}

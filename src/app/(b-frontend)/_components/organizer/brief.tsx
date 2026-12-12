"use client";

import { useState } from "react";
import type { OrganizerOptions } from "@/lib/types";
import { draftCampaign, isDemo } from "../api";
import { type Brief, setBrief, update } from "./store";
import { tr } from "../i18n";
import { sv } from "../server-text";

type Text = "artist" | "objective" | "reward" | "stock";
type Named = { id: string; name: string };

const required = (): [Text, string][] => [
  ["objective", tr("Scrie ce vrea sponsorul să obțină.", "Write what the sponsor wants to achieve.")],
  ["artist", tr("Scrie artistul ai cărui fani joacă.", "Write the artist whose fans are playing.")],
  ["reward", tr("Scrie ce câștigă fanii.", "Write what fans win.")],
];

export function BriefStep({ brief, options, hasDraft }: { brief: Brief; options: OrganizerOptions; hasDraft: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field?: Text; text: string } | null>(null);
  const event = options.events.find((e) => e.id === brief.eventId) ?? options.events[0];
  const sponsor = options.sponsors.find((s) => s.id === brief.sponsorId) ?? options.sponsors[0];

  const blank = (field: Text, label: string, placeholder: string) => (
    <span className="blank" data-fit={brief[field] || placeholder} data-bad={error?.field === field || undefined}>
      <textarea
        id={`brief-${field}`} rows={1} aria-label={label} placeholder={placeholder} value={brief[field]} maxLength={140}
        inputMode={field === "stock" ? "numeric" : undefined} aria-invalid={error?.field === field || undefined}
        onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
        onChange={(e) => {
          const v = e.target.value.replace(/\n/g, " ");
          setBrief({ [field]: field === "stock" ? v.replace(/\D/g, "").slice(0, 6) : v });
          if (error?.field === field) setError(null);
        }}
      />
    </span>
  );
  const pick = (label: string, value: Named, list: Named[], on: (id: string) => void) => (
    <span className="blank blank-pick" data-fit={value.name}>
      <select aria-label={label} value={value.id} onChange={(e) => on(e.target.value)}>
        {list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </span>
  );

  function fail(field: Text, text: string) {
    setError({ field, text });
    document.getElementById(`brief-${field}`)?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const gap = required().find(([f]) => !brief[f].trim());
    if (gap) return fail(...gap);
    if (brief.stock && Number(brief.stock) === 0) return fail("stock", tr("Ai nevoie de cel puțin un premiu. Lasă gol dacă sunt nelimitate.", "You need at least one prize. Leave it empty if there's no limit."));
    setError(null);
    setBusy(true);
    try {
      const draft = await draftCampaign({
        eventName: event.name, sponsorName: sponsor.name, artistName: brief.artist.trim(),
        objective: brief.objective.trim(), rewardTitle: brief.reward.trim(), factSheet: brief.facts.trim(),
      }, isDemo(event.id));
      // Toate întrebările valorează la fel, ca pragul să se poată alege în răspunsuri corecte.
      const count = draft.questions.length;
      const total = draft.questions.reduce((s, q) => s + q.points, 0) || 1;
      const need = Math.min(count, Math.max(1, Math.round((draft.rewardScoreThreshold / total) * count)));
      update({
        step: "draft", created: null,
        brief: { ...brief, eventId: event.id, sponsorId: sponsor.id },
        draft: {
          ...draft, name: sv(draft.name), description: sv(draft.description), rewardScoreThreshold: need * 10,
          rewardTitle: draft.rewardTitle.charAt(0).toUpperCase() + draft.rewardTitle.slice(1),
          questions: draft.questions.map((q) => ({ ...q, prompt: sv(q.prompt), options: q.options.map(sv), points: 10 })),
        },
      });
    } catch {
      setError({ text: tr("Nu am putut pregăti campania. Verifică internetul și încearcă din nou. Ce ai scris rămâne aici.", "Couldn't prepare the campaign. Check your internet and try again. What you wrote stays here.") });
      setBusy(false);
    }
  }

  return (
    <form className="brief" onSubmit={submit} data-busy={busy || undefined} noValidate>
      <fieldset disabled={busy}>
        <div className="brief-head">
          <h1>{tr("Campanie nouă", "New campaign")}</h1>
          <button
            type="button" className="org-link"
            onClick={() => { setError(null); setBrief({ artist: "Nova Kane", objective: tr("aducă lumea la stand", "bring people to the booth"), reward: tr("o băutură rece", "a cold drink"), stock: "50" }); }}
          >
            {tr("Completează un exemplu", "Fill in an example")}
          </button>
        </div>
        <p className="madlib">
          {tr("La ", "At ")}{pick("Festival", event, options.events, (eventId) => setBrief({ eventId }))},{" "}
          {pick("Sponsor", sponsor, options.sponsors, (sponsorId) => setBrief({ sponsorId }))}{" "}
          {tr("vrea să ", "wants to ")}{blank("objective", tr("Ce vrea sponsorul să obțină", "What the sponsor wants to achieve"), tr("aducă lumea la stand", "bring people to the booth"))}.
          {" "}{tr("Fanii ", "Fans of ")}{blank("artist", "Artist", tr("numele artistului", "artist name"))}{tr(" răspund la cinci întrebări și câștigă ", " answer five questions and win ")}{blank("reward", tr("Premiu", "Prize"), tr("premiul", "the prize"))}.
          {" "}{tr("Premii pregătite: ", "Prizes ready: ")}{blank("stock", tr("Câte premii sunt, gol înseamnă nelimitat", "How many prizes, empty means no limit"), tr("nelimitat", "no limit"))}.
        </p>

        <div className="brief-more">
          <div>
            <label htmlFor="brief-facts">{tr("Ce știi sigur despre ", "What do you know for sure about ")}{brief.artist.trim() || "artist"}?</label>
            <p id="facts-help">{tr("AI-ul întreabă despre artist doar din ce scrii aici. Dacă lași gol, întreabă despre festival și sponsor.", "The AI asks about the artist only from what you write here. If you leave it empty, it asks about the festival and the sponsor.")}</p>
            <textarea id="brief-facts" className="org-field" rows={3} aria-describedby="facts-help" value={brief.facts} onChange={(e) => setBrief({ facts: e.target.value })} />
          </div>
          <label className="org-check">
            <input type="checkbox" checked={brief.adult} onChange={(e) => setBrief({ adult: e.target.checked })} />
            {tr("Premiul e doar pentru 18+. Standul verifică actul.", "The prize is 18+ only. The booth checks ID.")}
          </label>
        </div>
      </fieldset>
      <Running list={options.campaigns.filter((c) => c.status !== "draft")} />

      <div className="org-bar">
        {hasDraft && !busy && <button type="button" className="org-link" onClick={() => update({ step: "draft" })}>{tr("Înapoi la întrebări", "Back to the questions")}</button>}
        <p role="alert">{error?.text}</p>
        <button className="org-btn" disabled={busy}>{busy ? tr("Pregătesc campania…", "Preparing the campaign…") : hasDraft ? tr("Scrie alte întrebări", "Write other questions") : tr("Pregătește campania", "Prepare the campaign")}</button>
      </div>
    </form>
  );
}

/** Campaniile de pe server, cu drumul direct la ecran și la cifre. */
function Running({ list }: { list: OrganizerOptions["campaigns"] }) {
  if (!list.length) return null;
  return (
    <section className="running" aria-labelledby="running">
      <h2 id="running">{tr("Campaniile tale", "Your campaigns")}</h2>
      <ul>
        {list.map((c) => (
          <li key={c.id}>
            <span>{sv(c.name)}<small>{c.isSimulation ? tr("date simulate", "simulated data") : { active: tr("pornită", "live"), paused: tr("în pauză", "paused"), completed: tr("încheiată", "finished"), draft: "" }[c.status]}</small></span>
            {!c.isSimulation && <a href={`/stage/${c.id}`} target="_blank">{tr("Ecran", "Screen")}</a>}
            <a href={`/analytics/${c.id}`} target="_blank">{tr("Cifre", "Numbers")}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

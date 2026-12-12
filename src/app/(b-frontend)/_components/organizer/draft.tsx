"use client";

import { useState } from "react";
import type { CampaignDraft, QuestionDraft } from "@/lib/types";
import { activateCampaign, ApiError, createCampaign, isDemo } from "../api";
import { type State, setDraft, update } from "./store";
import { tr } from "../i18n";

/** Scris din cifrele finale, ca fanul să nu citească un prag sau un premiu schimbat între timp. */
const rules = (questions: number, need: number, adult: boolean) =>
  tr(`Răspunde la ${questions === 1 ? "o întrebare" : `${questions} întrebări`}. ${need === 1 ? "Un răspuns corect îți aduce" : `Cel puțin ${need} răspunsuri corecte îți aduc`} premiul.${adult ? " Premiul se dă doar de la 18 ani." : ""}`, `Answer ${questions === 1 ? "one question" : `${questions} questions`}. ${need === 1 ? "One right answer wins you" : `At least ${need} right answers win you`} the prize.${adult ? " The prize is 18+ only." : ""}`);

function problem(q: QuestionDraft): string | null {
  const options = q.options.map((o) => o.trim().toLowerCase());
  if (!q.prompt.trim()) return tr("Scrie întrebarea.", "Write the question.");
  if (options.some((o) => !o)) return tr("Completează toate răspunsurile.", "Fill in all the answers.");
  if (new Set(options).size < options.length) return tr("Două răspunsuri sunt la fel.", "Two answers are the same.");
  return null;
}

export function DraftStep({ state, draft, sponsorName }: { state: State; draft: CampaignDraft; sponsorName: string }) {
  const { brief, price, created } = state;
  const [open, setOpen] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false); // problemele apar abia după prima încercare de pornire
  const need = draft.rewardScoreThreshold / 10;

  const edit = (i: number, patch: Partial<QuestionDraft>) =>
    setDraft({ questions: draft.questions.map((q, n) => (n === i ? { ...q, ...patch } : q)) });

  function fail(id: string, text: string) {
    setError(text);
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "center" }); // altfel rămâne ascuns sub bara de jos
    });
  }

  async function launch() {
    setChecked(true);
    if (!draft.name.trim()) return fail("draft-name", tr("Dă-i campaniei un nume.", "Give the campaign a name."));
    if (/^\s*simulare/i.test(draft.name)) return fail("draft-name", tr("Numele nu poate începe cu „Simulare”. Cuvântul e păstrat pentru datele de probă.", "The name can't start with “Simulare”. That word is kept for test data."));
    if (!draft.rewardTitle.trim()) return fail("draft-reward", tr("Scrie ce primește fanul.", "Write what the fan gets."));
    const bad = draft.questions.findIndex(problem);
    if (bad >= 0) {
      setOpen(bad);
      return fail(`prompt-${bad}`, tr(`Întrebarea ${bad + 1}: ${problem(draft.questions[bad])}`, `Question ${bad + 1}: ${problem(draft.questions[bad])}`));
    }
    setError("");
    setBusy(true);
    try {
      const made = created ?? await createCampaign({
        eventId: brief.eventId, sponsorId: brief.sponsorId,
        campaign: {
          name: draft.name.trim(), description: draft.description.trim(), instructions: rules(draft.questions.length, need, brief.adult),
          objective: brief.objective.trim(), rewardTitle: draft.rewardTitle.trim(), rewardScoreThreshold: draft.rewardScoreThreshold,
          rewardStock: brief.stock ? Number(brief.stock) : null, rewardAgeRestricted: brief.adult,
          activationPriceEur: price ? Number(price) : null,
          questions: draft.questions.map((q) => ({ ...q, prompt: q.prompt.trim(), options: q.options.map((o) => o.trim()) })),
        },
      });
      if (!created) update({ created: made });
      const { joinUrl } = await activateCampaign(made.campaignId);
      update({ step: "live", created: { ...made, joinUrl } });
    } catch (e) {
      setError(e instanceof ApiError && e.code === "VALIDATION_ERROR" ? tr("Serverul nu a acceptat campania. Verifică numele, premiul și întrebările, apoi încearcă din nou.", "The server didn't accept the campaign. Check the name, the prize and the questions, then try again.") : tr("Nu am putut porni campania. Verifică internetul și încearcă din nou. Nu s-a pierdut nimic.", "Couldn't start the campaign. Check your internet and try again. Nothing was lost."));
      setBusy(false);
    }
  }

  const shown = draft.questions[open] ?? draft.questions[0];
  return (
    <div className="draft">
      <fieldset className="draft-main" disabled={busy}>
        <button type="button" className="org-link" onClick={() => update({ step: "brief" })}>{tr("Înapoi la descriere", "Back to the description")}</button>
        <h1 className="sr-only">{tr("Verifică campania", "Check the campaign")}</h1>
        <p className="draft-note">
          {isDemo(brief.eventId)
            ? tr("Campanie de probă: textul e un șablon, nu scris de AI. Schimbă orice nu ți se potrivește.", "Practice campaign: the text is a template, not written by AI. Change anything that doesn't fit.")
            : draft.source === "fallback"
              ? tr("AI-ul nu a răspuns, așa că vezi un șablon. Verifică fiecare întrebare.", "The AI didn't answer, so this is a template. Check every question.")
              : tr("Scris de AI. Verifică fiecare întrebare înainte să pornești campania.", "Written by AI. Check every question before you start the campaign.")}
        </p>

        <label htmlFor="draft-name" className="sr-only">{tr("Numele campaniei", "Campaign name")}</label>
        <span className="draft-name" data-fit={draft.name || tr("Numele campaniei", "Campaign name")}>
          <textarea
            id="draft-name" rows={1} maxLength={80} placeholder={tr("Numele campaniei", "Campaign name")} value={draft.name}
            onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
            onChange={(e) => setDraft({ name: e.target.value.replace(/\n/g, " ") })}
          />
        </span>
        <label htmlFor="draft-text" className="draft-label">{tr("Ce citește fanul înainte să joace", "What the fan reads before playing")}</label>
        <textarea id="draft-text" className="org-field" rows={2} maxLength={200} value={draft.description} onChange={(e) => setDraft({ description: e.target.value })} />

        <h2>{tr("Întrebări", "Questions")}</h2>
        <ol className="questions">
          {draft.questions.map((q, i) => {
            const bad = checked ? problem(q) : null;
            return (
              <li key={i} data-open={i === open || undefined}>
                <h3>
                  <button type="button" aria-expanded={i === open} onClick={() => setOpen(i)}>
                    <b>{i + 1}</b>
                    <span>{q.prompt || tr("Întrebare fără text", "Question with no text")}<small data-bad={bad ? true : undefined}>{bad ?? q.options[q.correctOptionIndex]}</small></span>
                  </button>
                </h3>
                {i === open && (
                  <div className="question">
                    <label htmlFor={`prompt-${i}`}>{tr("Întrebarea", "Question")}</label>
                    <textarea id={`prompt-${i}`} className="org-field" rows={2} maxLength={160} value={q.prompt} onChange={(e) => edit(i, { prompt: e.target.value.replace(/\n/g, " ") })} />
                    <fieldset>
                      <legend>{tr("Răspunsuri. Bifează-l pe cel corect.", "Answers. Mark the right one.")}</legend>
                      {q.options.map((o, n) => (
                        <div key={n} className="option" data-right={n === q.correctOptionIndex || undefined}>
                          <input type="radio" name={`right-${i}`} aria-label={tr(`Răspunsul ${n + 1} e corect`, `Answer ${n + 1} is right`)} checked={n === q.correctOptionIndex} onChange={() => edit(i, { correctOptionIndex: n })} />
                          <input type="text" aria-label={tr(`Răspunsul ${n + 1}`, `Answer ${n + 1}`)} maxLength={80} value={o} onChange={(e) => edit(i, { options: q.options.map((x, m) => (m === n ? e.target.value : x)) })} />
                        </div>
                      ))}
                    </fieldset>
                    {bad && <p className="question-bad">{bad}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <h2>{tr("Premiu", "Prize")}</h2>
        <div className="prize">
          <label htmlFor="draft-reward">{tr("Ce primește fanul", "What the fan gets")}</label>
          <input id="draft-reward" className="org-field" maxLength={80} value={draft.rewardTitle} onChange={(e) => setDraft({ rewardTitle: e.target.value })} />
          <fieldset className="need">
            <legend>{tr("Câte răspunsuri corecte îi trebuie", "How many right answers they need")}</legend>
            <div>
              {draft.questions.map((_, i) => (
                <label key={i}>
                  <input type="radio" name="need" checked={need === i + 1} onChange={() => setDraft({ rewardScoreThreshold: (i + 1) * 10 })} />
                  <span>{i + 1}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label htmlFor="draft-price">{tr("Cât plătește sponsorul, în euro (opțional)", "What the sponsor pays, in euro (optional)")}</label>
          <input id="draft-price" className="org-field" inputMode="numeric" value={price} aria-describedby="price-help" onChange={(e) => update({ price: e.target.value.replace(/\D/g, "").slice(0, 7), created: null })} />
          <p id="price-help">{tr("Așa îi arătăm sponsorului cât l-a costat fiecare premiu ridicat. Fanii nu văd suma.", "This is how we show the sponsor what each picked-up prize cost. Fans don't see the amount.")}</p>
        </div>
      </fieldset>

      <aside className="preview" aria-hidden="true">
        <div className="preview-phone">
          <div className="preview-steps">{draft.questions.map((_, i) => <i key={i} data-on={i <= open || undefined} />)}</div>
          <p>{sponsorName}</p>
          <strong>{shown.prompt}</strong>
          {shown.options.map((o, i) => <span key={i}>{o}</span>)}
        </div>
        <p>{tr("Așa vede fanul", "What the fan sees")}</p>
      </aside>

      <div className="org-bar">
        <p role="alert">{error}</p>
        {!error && <p className="org-hint">{tr("După pornire, întrebările nu se mai pot schimba.", "Once it starts, the questions can't be changed.")}</p>}
        <button type="button" className="org-btn" disabled={busy} onClick={launch}>{busy ? tr("Pornesc…", "Starting…") : tr("Pornește campania", "Start the campaign")}</button>
      </div>
    </div>
  );
}

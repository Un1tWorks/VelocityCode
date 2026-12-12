"use client";

import { useState } from "react";
import type { CampaignStats } from "@/lib/types";
import { locale, tr } from "../i18n";

// Ce nu a mers, spus de sponsor. Contractul nu are încă o rută pentru asta, deci notele rămân în acest browser și pleacă prin copiere.
const PROBLEMS = {
  get trafic() { return tr("Puțini oameni la stand", "Too few people at the booth"); }, get joc() { return tr("Oamenii nu joacă sau nu termină", "People don't play or don't finish"); }, get premii() { return tr("Premii și coduri", "Prizes and codes"); }, get tehnic() { return tr("Ceva tehnic nu a mers", "Something technical broke"); },
  get public() { return tr("Nu e publicul nostru", "Not our audience"); }, get raport() { return tr("Cifrele nu ne ajung", "The numbers aren't enough"); }, get cost() { return tr("Costuri și organizare", "Costs and organization"); }, get alta() { return tr("Altceva", "Something else"); },
} as const;
type Problem = keyof typeof PROBLEMS;
const weights = () => tr(["Mică", "Medie", "Mare", "Critică"], ["Low", "Medium", "High", "Critical"]);
type Note = { at: number; problem: Problem; weight: number; text: string; wish: string };
type Saved = { notes: Note[]; grade: number };

const key = (id: string) => `bopit.feedback.${id}`;
function read(id: string): Saved {
  try { return { notes: [], grade: 0, ...JSON.parse(localStorage.getItem(key(id)) ?? "{}") } as Saved; } catch { return { notes: [], grade: 0 }; }
}
const num = (n: number) => n.toLocaleString(locale());

/** Ce arată deja cifrele campaniei, lângă problema la care se potrivesc. */
function clues(s: CampaignStats): Partial<Record<Problem, string>> {
  const quit = s.uniqueParticipants - s.completedActivities, left = s.rewardsUnlocked - s.verifiedRedemptions, idle = s.campaignVisits - s.uniqueParticipants;
  return {
    ...(s.campaignVisits && { trafic: tr(`La stand: ${num(s.verifiedRedemptions)} din ${num(s.campaignVisits)} care au deschis jocul`, `At the booth: ${num(s.verifiedRedemptions)} of ${num(s.campaignVisits)} who opened the game`) }),
    ...((idle > 0 || quit > 0) && { joc: tr(`Nu au intrat: ${num(Math.max(0, idle))}. Nu au terminat: ${num(Math.max(0, quit))}`, `Didn't join: ${num(Math.max(0, idle))}. Didn't finish: ${num(Math.max(0, quit))}`) }),
    ...((left > 0 || s.rewardsOutOfStock > 0) && { premii: tr(`Neridicate: ${num(Math.max(0, left))}. Fără stoc: ${num(s.rewardsOutOfStock)}`, `Not picked up: ${num(Math.max(0, left))}. Out of stock: ${num(s.rewardsOutOfStock)}`) }),
  };
}

export function Feedback({ id, name, stats, over }: { id: string; name: string; stats: CampaignStats; over: boolean }) {
  const [saved, setSaved] = useState(() => read(id)); // se montează după ce au venit cifrele, deci doar în browser
  const [problem, setProblem] = useState<Problem | null>(null);
  const [weight, setWeight] = useState(1);
  const [text, setText] = useState("");
  const [wish, setWish] = useState("");
  const [say, setSay] = useState("");
  const hints = clues(stats);
  const notes = [...saved.notes].sort((a, b) => b.weight - a.weight || b.at - a.at);

  function keep(next: Saved) {
    setSaved(next);
    try { localStorage.setItem(key(id), JSON.stringify(next)); } catch { return false; }
    return true;
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!problem) return setSay(tr("Alege întâi problema.", "Pick the problem first."));
    const ok = keep({ ...saved, notes: [...saved.notes, { at: Date.now(), problem, weight, text: text.trim(), wish: wish.trim() }] });
    setProblem(null); setWeight(1); setText(""); setWish("");
    setSay(ok ? tr("Salvat. Poți adăuga alta.", "Saved. You can add another one.") : tr("Browserul nu a putut salva. Copiază lista înainte să închizi pagina.", "The browser couldn't save it. Copy the list before you close the page."));
  }
  async function copy() {
    const lines = [
      tr(`Ce nu a mers: ${name}${stats.isSimulation ? " (simulare)" : ""}`, `What went wrong: ${name}${stats.isSimulation ? " (simulation)" : ""}`), ...(saved.grade ? [tr(`Nota activării: ${saved.grade} din 5`, `Activation rating: ${saved.grade} out of 5`)] : []),
      ...notes.flatMap((n) => ["", tr(`${PROBLEMS[n.problem]}, gravitate ${weights()[n.weight].toLowerCase()}`, `${PROBLEMS[n.problem]}, severity ${weights()[n.weight].toLowerCase()}`), ...(hints[n.problem] ? [hints[n.problem]!] : []), ...(n.text ? [n.text] : []), ...(n.wish ? [tr(`Ne-ar ajuta: ${n.wish}`, `What would help: ${n.wish}`)] : [])]),
    ];
    try { await navigator.clipboard.writeText(lines.join("\n")); setSay(tr("Copiat. Trimite-l organizatorului.", "Copied. Send it to the organizer.")); } catch { setSay(tr("Nu am putut copia.", "Couldn't copy.")); }
  }

  return (
    <section className="feedback" aria-labelledby="probleme">
      <div className="feedback-ask">
        <h2 id="probleme">{over ? tr("Ce nu a mers?", "What went wrong?") : tr("Ceva nu merge?", "Something not working?")}</h2>
        <p>{tr("Spune-ne problema, ca organizatorul să o repare ", "Tell us the problem so the organizer can fix it ")}{over ? tr("până la ediția următoare", "before the next edition") : tr("cât încă e timp", "while there's still time")}.</p>
        <fieldset className="pills">
          <legend>{tr("Ce notă dai activării?", "How do you rate the activation?")}</legend>
          <div>{[1, 2, 3, 4, 5].map((n) => (
            <label key={n}><input type="radio" name="nota" checked={saved.grade === n} onChange={() => keep({ ...saved, grade: n })} /><span>{n}</span></label>
          ))}</div>
        </fieldset>
      </div>

      <div className="feedback-body">
        <form onSubmit={submit}>
          <fieldset className="problems">
            <legend>{tr("Care e problema?", "What's the problem?")}</legend>
            {(Object.keys(PROBLEMS) as Problem[]).map((p) => (
              <label key={p}>
                <input type="radio" name="problema" checked={problem === p} onChange={() => { setProblem(p); setSay(""); }} />
                <span>{PROBLEMS[p]}{hints[p] && <small>{hints[p]}</small>}</span>
              </label>
            ))}
          </fieldset>
          {problem && (
            <>
              <fieldset className="pills">
                <legend>{tr("Cât de gravă e?", "How serious is it?")}</legend>
                <div>{weights().map((w, i) => <label key={w}><input type="radio" name="gravitate" checked={weight === i} onChange={() => setWeight(i)} /><span>{w}</span></label>)}</div>
              </fieldset>
              <label htmlFor="ce">{tr("Ce s-a întâmplat", "What happened")}</label>
              <textarea id="ce" rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} />
              <label htmlFor="vrei">{tr("Ce v-ar fi ajutat (opțional)", "What would have helped (optional)")}</label>
              <textarea id="vrei" rows={2} maxLength={400} value={wish} onChange={(e) => setWish(e.target.value)} />
              <button>{tr("Salvează problema", "Save the problem")}</button>
            </>
          )}
          <p role="status">{say}</p>
        </form>

        {notes.length > 0 && (
          <div className="notes">
            <h3>{tr("Probleme salvate, cele mai grave primele", "Saved problems, most serious first")}</h3>
            <ul>{notes.map((n) => (
              <li key={n.at}>
                <div><strong>{PROBLEMS[n.problem]}</strong> <span>{tr("Gravitate ", "Severity: ")}{weights()[n.weight].toLowerCase()}</span>{n.text && <p>{n.text}</p>}{n.wish && <p>{tr("Ne-ar ajuta: ", "What would help: ")}{n.wish}</p>}</div>
                <button type="button" aria-label={tr(`Șterge: ${PROBLEMS[n.problem]}`, `Delete: ${PROBLEMS[n.problem]}`)} onClick={() => { keep({ ...saved, notes: saved.notes.filter((x) => x.at !== n.at) }); setSay(tr("Șters.", "Deleted.")); }}>{tr("Șterge", "Delete")}</button>
              </li>
            ))}</ul>
          </div>
        )}
        {(notes.length > 0 || saved.grade > 0) && (
          <div className="feedback-send">
            <p>{tr("Nota și problemele rămân doar în acest browser. Copiază-le și trimite-le organizatorului.", "The rating and the problems stay in this browser only. Copy them and send them to the organizer.")}</p>
            <button type="button" onClick={copy}>{tr("Copiază tot", "Copy everything")}</button>
          </div>
        )}
      </div>
    </section>
  );
}

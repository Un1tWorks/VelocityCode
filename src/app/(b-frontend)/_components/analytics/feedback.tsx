"use client";

import { useState } from "react";
import type { CampaignStats } from "@/lib/types";

// Ce nu a mers, spus de sponsor. Contractul nu are încă o rută pentru asta, deci notele rămân în acest browser și pleacă prin copiere.
const PROBLEMS = {
  trafic: "Puțini oameni la stand", joc: "Oamenii nu joacă sau nu termină", premii: "Premii și coduri", tehnic: "Ceva tehnic nu a mers",
  public: "Nu e publicul nostru", raport: "Cifrele nu ne ajung", cost: "Costuri și organizare", alta: "Altceva",
} as const;
type Problem = keyof typeof PROBLEMS;
const WEIGHT = ["Mică", "Medie", "Mare", "Critică"];
type Note = { at: number; problem: Problem; weight: number; text: string; wish: string };
type Saved = { notes: Note[]; grade: number };

const key = (id: string) => `bopit.feedback.${id}`;
function read(id: string): Saved {
  try { return { notes: [], grade: 0, ...JSON.parse(localStorage.getItem(key(id)) ?? "{}") } as Saved; } catch { return { notes: [], grade: 0 }; }
}
const num = (n: number) => n.toLocaleString("ro-RO");

/** Ce arată deja cifrele campaniei, lângă problema la care se potrivesc. */
function clues(s: CampaignStats): Partial<Record<Problem, string>> {
  const quit = s.uniqueParticipants - s.completedActivities, left = s.rewardsUnlocked - s.verifiedRedemptions, idle = s.campaignVisits - s.uniqueParticipants;
  return {
    ...(s.campaignVisits && { trafic: `La stand: ${num(s.verifiedRedemptions)} din ${num(s.campaignVisits)} care au deschis jocul` }),
    ...((idle > 0 || quit > 0) && { joc: `Nu au intrat: ${num(Math.max(0, idle))}. Nu au terminat: ${num(Math.max(0, quit))}` }),
    ...((left > 0 || s.rewardsOutOfStock > 0) && { premii: `Neridicate: ${num(Math.max(0, left))}. Fără stoc: ${num(s.rewardsOutOfStock)}` }),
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
    if (!problem) return setSay("Alege întâi problema.");
    const ok = keep({ ...saved, notes: [...saved.notes, { at: Date.now(), problem, weight, text: text.trim(), wish: wish.trim() }] });
    setProblem(null); setWeight(1); setText(""); setWish("");
    setSay(ok ? "Salvat. Poți adăuga alta." : "Browserul nu a putut salva. Copiază lista înainte să închizi pagina.");
  }
  async function copy() {
    const lines = [
      `Ce nu a mers: ${name}${stats.isSimulation ? " (simulare)" : ""}`, ...(saved.grade ? [`Nota activării: ${saved.grade} din 5`] : []),
      ...notes.flatMap((n) => ["", `${PROBLEMS[n.problem]}, gravitate ${WEIGHT[n.weight].toLowerCase()}`, ...(hints[n.problem] ? [hints[n.problem]!] : []), ...(n.text ? [n.text] : []), ...(n.wish ? [`Ne-ar ajuta: ${n.wish}`] : [])]),
    ];
    try { await navigator.clipboard.writeText(lines.join("\n")); setSay("Copiat. Trimite-l organizatorului."); } catch { setSay("Nu am putut copia."); }
  }

  return (
    <section className="feedback" aria-labelledby="probleme">
      <div className="feedback-ask">
        <h2 id="probleme">{over ? "Ce nu a mers?" : "Ceva nu merge?"}</h2>
        <p>Spune-ne problema, ca organizatorul să o repare {over ? "până la ediția următoare" : "cât încă e timp"}.</p>
        <fieldset className="pills">
          <legend>Ce notă dai activării?</legend>
          <div>{[1, 2, 3, 4, 5].map((n) => (
            <label key={n}><input type="radio" name="nota" checked={saved.grade === n} onChange={() => keep({ ...saved, grade: n })} /><span>{n}</span></label>
          ))}</div>
        </fieldset>
      </div>

      <div className="feedback-body">
        <form onSubmit={submit}>
          <fieldset className="problems">
            <legend>Care e problema?</legend>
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
                <legend>Cât de gravă e?</legend>
                <div>{WEIGHT.map((w, i) => <label key={w}><input type="radio" name="gravitate" checked={weight === i} onChange={() => setWeight(i)} /><span>{w}</span></label>)}</div>
              </fieldset>
              <label htmlFor="ce">Ce s-a întâmplat</label>
              <textarea id="ce" rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} />
              <label htmlFor="vrei">Ce v-ar fi ajutat (opțional)</label>
              <textarea id="vrei" rows={2} maxLength={400} value={wish} onChange={(e) => setWish(e.target.value)} />
              <button>Salvează problema</button>
            </>
          )}
          <p role="status">{say}</p>
        </form>

        {notes.length > 0 && (
          <div className="notes">
            <h3>Probleme salvate, cele mai grave primele</h3>
            <ul>{notes.map((n) => (
              <li key={n.at}>
                <div><strong>{PROBLEMS[n.problem]}</strong> <span>Gravitate {WEIGHT[n.weight].toLowerCase()}</span>{n.text && <p>{n.text}</p>}{n.wish && <p>Ne-ar ajuta: {n.wish}</p>}</div>
                <button type="button" aria-label={`Șterge: ${PROBLEMS[n.problem]}`} onClick={() => { keep({ ...saved, notes: saved.notes.filter((x) => x.at !== n.at) }); setSay("Șters."); }}>Șterge</button>
              </li>
            ))}</ul>
          </div>
        )}
        {(notes.length > 0 || saved.grade > 0) && (
          <div className="feedback-send">
            <p>Nota și problemele rămân doar în acest browser. Copiază-le și trimite-le organizatorului.</p>
            <button type="button" onClick={copy}>Copiază tot</button>
          </div>
        )}
      </div>
    </section>
  );
}

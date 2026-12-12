"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { anyDrop, dealDrop, dropGrades, type DropPrompt, dropPrompt, dropPromptCount, dropRanking, type DropRival, type DropVerdict, findRival, judgeDrop, rareDrop, rivalDrop } from "../api";
import { Abyss, type Ball, ballAlone, BOTTOM, type Dive, gradeColors } from "./abyss";
import type { BandPass } from "./band";
import { type DropSound, startSound } from "./drop-sound";
import { type DropSave, type Fan, updateDrop } from "./fan-store";
import { bigNumber, Led } from "./led";
import { DROP_RUNS, dropPoints, earn, points } from "./points";
import { Icon } from "./visuals";
import "./drop.css";

type Mode = "clasic" | "nesfarsit" | "duel";
type Turn = { prompt: DropPrompt; mine: DropVerdict; seconds: number; rival?: DropVerdict; rivalSeconds: number };
/** `grades` există doar când adversarul e un prieten: partida lui a venit prin link. */
type Run = { mode: Mode; prompts: DropPrompt[]; rival?: DropRival; grades?: number[] };

const modes: Record<Mode, { name: string; text: string }> = {
  clasic: { name: "Clasic", text: "Șapte cerințe. Petrecerea e la 7.000 m." },
  nesfarsit: { name: "Nesfârșit", text: "Trei baterii. Pierzi una când nu ai răspuns." },
  duel: { name: "1 la 1", text: "Aceleași șapte cerințe, doi jucători, câte 15 secunde." },
};
const balls: { id: Ball; name: string; from: number }[] = [
  { id: "disco", name: "Glob", from: 0 }, { id: "vinil", name: "Vinil", from: 5000 }, { id: "boxa", name: "Boxă", from: 15000 }, { id: "meduza", name: "Meduză", from: 30000 },
];
const none: DropVerdict = { answer: "", grade: 0 };
const depthOf = (list: (DropVerdict | undefined)[]) => list.reduce((s, v) => s + dropGrades[v?.grade ?? 0].points * 10, 0);
const buzz = (ms: number | number[]) => navigator.vibrate?.(ms);
export const metres = (m: number) => `${Math.round(m).toLocaleString("ro-RO")} m`;

// Provocarea încape în link: șapte cerințe și șapte trepte. Merge între doi prieteni fără server.
const encode = (turns: Turn[]) => turns.map((t) => t.prompt.id.toString(36)).join("") + turns.map((t) => t.mine.grade).join("");
function decode(code?: string): Run | null {
  if (!code || !/^[0-9a-z]{7}[0-6]{7}$/.test(code)) return null;
  const prompts = [...code.slice(0, 7)].map((c) => dropPrompt(parseInt(c, 36))).filter((p) => p !== undefined);
  return prompts.length === 7 ? { mode: "duel", prompts, rival: { name: "Prietenul tău", rating: 0 }, grades: [...code.slice(7)].map(Number) } : null;
}

/** 1 câștigi, -1 pierzi. La metri egali câștigă cine a răspuns mai repede. */
function verdict(turns: Turn[]) {
  const me = depthOf(turns.map((t) => t.mine)), you = depthOf(turns.map((t) => t.rival));
  if (me !== you) return Math.sign(me - you);
  if (!turns[0].rivalSeconds) return 0; // prietenul nu are timpul în link
  return Math.sign(turns.reduce((s, t) => s + t.rivalSeconds - t.seconds, 0));
}

export function Drop({ pass, fan, code }: { pass: BandPass; fan: Fan; code?: string }) {
  const [run, setRun] = useState<Run | null>(null);
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [gain, setGain] = useState(0);
  const [paid, setPaid] = useState(0);
  const [challenge, setChallenge] = useState(() => decode(code));
  const sound = useRef<DropSound | null>(null);
  const hush = () => { sound.current?.stop(); sound.current = null; };
  useEffect(() => hush, []);

  // Sunetul pornește chiar la apăsare; iPhone-ul nu îl lasă mai târziu.
  const wake = () => { hush(); sound.current = startSound(fan.drop.mute); };

  function end(list: Turn[]) {
    if (!run) return;
    const { mode, rival, grades } = run, mine = depthOf(list.map((t) => t.mine));
    const change = rival && !grades ? Math.round(32 * ((verdict(list) + 1) / 2 - 1 / (1 + 10 ** ((rival.rating - fan.drop.rating) / 400)))) : 0;
    setGain(change);
    updateDrop((d) => {
      const ids = list.map((t) => t.prompt.id), seen = [...new Set([...d.seen, ...ids])];
      return {
        best: mode === "nesfarsit" ? d.best : Math.max(d.best, mine), endless: mode === "nesfarsit" ? Math.max(d.endless, mine) : d.endless,
        total: d.total + mine, rating: d.rating + change, seen: seen.length > dropPromptCount - 7 ? ids : seen,
      };
    });
    // Doar primele căderi din seară aduc puncte, ca nimeni să nu golească standurile jucând la nesfârșit.
    const runs = fan.log.filter((e) => e.key.startsWith("drop-")).length;
    setPaid(runs < DROP_RUNS ? earn(`drop-${runs + 1}`, `Drop, ${metres(mine)}`, dropPoints(mine)) : 0);
    hush();
    setTurns(list);
  }

  if (run && turns) return <Result run={run} turns={turns} gain={gain} paid={paid} pass={pass} save={fan.drop} onAgain={() => { setChallenge(null); setRun(null); setTurns(null); }} />;
  if (run) return <Play run={run} save={fan.drop} sound={sound} onEnd={end} />;
  return <Menu save={fan.drop} challenge={challenge} onWake={wake} onStart={setRun} />;
}

function Menu({ save, challenge, onWake, onStart }: { save: DropSave; challenge: Run | null; onWake: () => void; onStart: (r: Run) => void }) {
  const [mode, setMode] = useState<Mode>("clasic");
  const [wait, setWait] = useState(false);
  const ball = balls.find((b) => b.id === save.ball)?.id ?? "disco";
  const dive = useRef<Dive>({ to: 0, ball, floor: true });
  useEffect(() => { dive.current.ball = ball; }, [ball]);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const best = mode === "clasic" ? save.best : save.endless;

  async function go() {
    onWake();
    if (challenge) return onStart(challenge);
    const prompts = dealDrop(mode === "nesfarsit" ? dropPromptCount : 7, save.seen);
    if (mode !== "duel") return onStart({ mode, prompts });
    setWait(true);
    const rival = await findRival(save.rating);
    if (alive.current) onStart({ mode, prompts, rival });
  }

  return (
    <main className="fan drop drop-menu">
      <Abyss dive={dive} at={0.42} />
      <header className="drop-top"><a href="#jocuri">Înapoi</a></header>
      <div className="drop-title">
        <h1>Drop</h1>
        <p>
          {challenge
            ? `Un prieten a coborât la ${metres(depthOf(challenge.grades!.map((grade) => ({ answer: "", grade }))))}. Primești aceleași cerințe.`
            : "Globul a căzut de pe scenă. Cu cât răspunsul tău e mai rar, cu atât cade mai adânc."}
        </p>
      </div>
      <div className="drop-foot">
        {!challenge && (
          <>
            <div className="drop-modes" role="group" aria-label="Mod de joc">
              {(Object.keys(modes) as Mode[]).map((m) => <button key={m} type="button" aria-pressed={m === mode} disabled={wait} onClick={() => setMode(m)}>{modes[m].name}</button>)}
            </div>
            <p>{modes[mode].text} {mode === "duel" ? `Punctajul tău: ${save.rating}.` : best > 0 && `Recordul tău: ${metres(best)}.`}</p>
          </>
        )}
        <button type="button" className="btn" disabled={wait} onClick={go}>{wait ? "Căutăm un adversar…" : challenge ? "Accept provocarea" : "Dă-i drumul"}</button>
        <div className="drop-balls" role="group" aria-label="Ce cade">
          {balls.map((b) => {
            const locked = save.total < b.from;
            return (
              <button key={b.id} type="button" aria-pressed={b.id === ball} disabled={locked} onClick={() => updateDrop(() => ({ ball: b.id }))}>
                <span><Led paint={ballAlone(b.id)} cols={17} /></span>{locked ? metres(b.from) : b.name}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}

function Play({ run, save, sound, onEnd }: { run: Run; save: DropSave; sound: React.RefObject<DropSound | null>; onEnd: (turns: Turn[]) => void }) {
  const limit = run.mode === "duel" && !run.grades ? 15 : 25;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [lives, setLives] = useState(3);
  const [asking, setAsking] = useState(true);
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const dive = useRef<Dive>({ to: 0, rival: run.rival && 0, ball: balls.find((b) => b.id === save.ball)?.id ?? "disco", floor: run.mode !== "nesfarsit" });
  const round = useRef({ began: 0, busy: false, late: false, over: false });

  const step = asking ? turns.length : turns.length - 1;
  const prompt = run.prompts[step % run.prompts.length];
  const last = turns.at(-1);
  const [landed, setLanded] = useState(true);
  const finished = !asking && (run.mode === "nesfarsit" ? lives === 0 : turns.length === run.prompts.length);

  function settle(mine: DropVerdict) {
    const now = round.current;
    if (now.over) return;
    now.over = true;
    input.current?.blur();
    const seconds = Math.min(limit, (performance.now() - now.began) / 1000);
    const rival = run.grades ? { answer: "", grade: run.grades[step] } : run.rival && rivalDrop(prompt.id, run.rival.rating);
    const list = [...turns, { prompt, mine, seconds, rival, rivalSeconds: run.rival && !run.grades ? 4 + Math.random() * 10 : 0 }];
    dive.current = { ...dive.current, to: depthOf(list.map((t) => t.mine)), rival: rival && depthOf(list.map((t) => t.rival)), hit: { grade: mine.grade, at: performance.now() } };
    sound.current?.layers(list.filter((t) => t.mine.grade).length);
    if (mine.grade) sound.current?.sink(mine.grade);
    buzz(mine.grade > 4 ? [30, 60, 30, 60, 90] : 25);
    if (!mine.grade) setLives((n) => n - 1);
    if (mine.grade === 6) setLives((n) => Math.min(3, n + 1));
    setTurns(list);
    setAsking(false);
    if (mine.grade) { setLanded(false); setTimeout(() => setLanded(true), 1500); }
  }

  async function answer(text: string) {
    const now = round.current;
    if (now.busy || now.over) return;
    if (!text.trim()) { if (now.late) settle(none); return; }
    now.busy = true;
    const said = await judgeDrop(prompt.id, text);
    now.busy = false;
    if (now !== round.current) return;
    if (said) return settle(said);
    if (now.late) return settle(none);
    setNote(`„${text.trim()}” nu trece. Mai încearcă.`);
    sound.current?.refuse();
    buzz([20, 40, 20]);
    input.current?.select();
  }

  // Doar pentru demo: scrie singur un răspuns, îl lasă o clipă pe ecran, apoi îl trimite.
  function surprise() {
    const now = round.current, box = input.current;
    if (!box || now.busy || now.over) return;
    box.value = anyDrop(prompt.id);
    setNote("");
    setTimeout(() => { if (now === round.current) void answer(box.value); }, 550);
  }

  // Când se termină timpul, ce a rămas scris se trimite singur.
  const timeUp = useRef(() => {});
  useEffect(() => { timeUp.current = () => { round.current.late = true; void answer(input.current?.value ?? ""); }; });
  useEffect(() => {
    if (!asking) return;
    round.current = { began: performance.now(), busy: false, late: false, over: false };
    const stop = setTimeout(() => timeUp.current(), limit * 1000);
    const ticks = [5, 4, 3, 2, 1].map((n) => setTimeout(() => sound.current?.tick(), (limit - n) * 1000));
    return () => { clearTimeout(stop); ticks.forEach(clearTimeout); };
  }, [asking, step, limit, sound]);

  return (
    <main className="fan drop">
      <Abyss dive={dive} at={0.64} ruler />
      <header className="drop-bar">
        <a href="#jocuri">Ieși</a>
        {run.mode === "nesfarsit"
          ? <span className="drop-lives" role="img" aria-label={`Baterii: ${lives} din 3`}>{[1, 2, 3].map((n) => <i key={n} data-on={n <= lives || undefined} />)}</span>
          : <span className="drop-steps" role="img" aria-label={`Cerința ${step + 1} din ${run.prompts.length}`}>{run.prompts.map((p, i) => <i key={p.id} data-now={i === step || undefined} style={turns[i] && { background: gradeColors[turns[i].mine.grade] }} />)}</span>}
        <button type="button" aria-label={save.mute ? "Pornește sunetul" : "Oprește sunetul"} onClick={() => { sound.current?.mute(!save.mute); updateDrop((d) => ({ mute: !d.mute })); }}><Icon name={save.mute ? "mute" : "sound"} /></button>
      </header>

      {asking ? (
        <section className="drop-ask" key={step}>
          <div className="play-time" aria-hidden="true"><i style={{ animationDuration: `${limit}s` }} /></div>
          <h1 id="cerinta">{prompt.text}</h1>
          <form onSubmit={(e) => { e.preventDefault(); void answer(input.current?.value ?? ""); }}>
            <input ref={input} autoFocus aria-labelledby="cerinta" placeholder="Un singur răspuns" maxLength={40} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" onChange={() => note && setNote("")} />
            <button type="submit" className="btn">Drop</button>
          </form>
          <div className="drop-under">
            <p role="status" data-bad={!!note || undefined}>{note || "Caută un răspuns rar, dar corect."}</p>
            <button type="button" className="drop-any" onClick={surprise}>Răspuns la întâmplare</button>
            <button type="button" className="text-btn" onClick={() => settle(none)}>Pas</button>
          </div>
        </section>
      ) : last && (
        <>
          <section className="drop-said" key={`r${step}`} style={{ "--g": gradeColors[last.mine.grade] } as React.CSSProperties} role="status">
            <h1>{dropGrades[last.mine.grade].name}</h1>
            <div className="drop-rare" role="img" aria-label={`Treapta ${last.mine.grade} din 6`}>{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} data-on={n <= last.mine.grade || undefined} />)}</div>
            {last.mine.grade > 0 && <p className="drop-word">„{last.mine.answer}”, cade {metres(dropGrades[last.mine.grade].points * 10)}</p>}
            <p>{dropGrades[last.mine.grade].line}{run.mode === "nesfarsit" && last.mine.grade === 6 && " Primești o baterie."}</p>
          </section>
          <div className="drop-foot">
            {run.rival && last.rival && (
              <p className="drop-versus"><b>{run.rival.name}</b> {last.rival.grade ? <>{last.rival.answer && `a spus „${last.rival.answer}” și `}a căzut {metres(dropGrades[last.rival.grade].points * 10)}.</> : "nu a avut răspuns."} E la {metres(depthOf(turns.map((t) => t.rival)))}.</p>
            )}
            <button type="button" className="btn" disabled={finished && !landed} onClick={() => { setNote(""); if (finished) onEnd(turns); else setAsking(true); }}>{finished ? "Vezi rezultatul" : "Următoarea"}</button>
          </div>
        </>
      )}
    </main>
  );
}

function Result({ run, turns, gain, paid, pass, save, onAgain }: { run: Run; turns: Turn[]; gain: number; paid: number; pass: BandPass; save: DropSave; onAgain: () => void }) {
  const mine = depthOf(turns.map((t) => t.mine)), theirs = depthOf(turns.map((t) => t.rival));
  const outcome = run.rival ? verdict(turns) : 0;
  const record = mine > 0 && mine === (run.mode === "nesfarsit" ? save.endless : save.best);
  const unlocked = balls.find((b) => b.from > save.total - mine && b.from <= save.total);
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}/app#drop/${encode(turns)}`;

  useEffect(() => { scrollTo(0, 0); }, []);

  async function share() {
    const text = `Am coborât la ${metres(mine)} în Drop. Treci de mine?`;
    try {
      if (navigator.share) return await navigator.share({ text, url: link });
      await navigator.clipboard.writeText(`${text} ${link}`);
      setCopied(true);
    } catch {} // a închis fereastra de trimitere
  }

  const title = run.rival
    ? outcome > 0 ? "Ai câștigat" : outcome < 0 ? `A câștigat ${run.grades ? "prietenul tău" : run.rival.name}` : "Egalitate"
    : mine >= BOTTOM && run.mode === "clasic" ? "Ai ajuns la petrecere" : mine >= 5000 ? "Auzi petrecerea" : mine >= 2500 ? "Mai jos de semnal" : mine > 0 ? "Abia te-ai udat" : "Globul e tot pe scenă";

  return (
    <main className="fan drop-done">
      <header className="drop-bar"><a href="#jocuri">Înapoi la jocuri</a></header>
      <div className="drop-total" role="img" aria-label={metres(mine)}><Led paint={bigNumber(String(mine), mine > 9999 ? 1 : 2)} live /></div>
      <section className="pad">
        <h1>{title}</h1>
        <p>
          {metres(mine)} în adâncime{run.rival && `, față de ${metres(theirs)}`}.{" "}
          {gain !== 0 && `Punctajul tău e acum ${save.rating} (${gain > 0 ? "+" : "−"}${Math.abs(gain)}). `}
          {record && !run.rival && "E recordul tău. "}
          {unlocked && `Ai deblocat: ${unlocked.name.toLowerCase()}.`}
        </p>
        {paid > 0
          ? <a className="drop-paid" href="#standuri"><b>+{points(paid)}</b><u>Vezi ce iei cu ele</u></a>
          : <p className="dim drop-unpaid">{mine ? `Punctele se dau pentru primele ${DROP_RUNS} căderi din seară.` : "Fără metri, fără puncte."}</p>}
        <button type="button" className="btn" onClick={onAgain}>Încă o cădere</button>
      </section>

      {run.mode !== "nesfarsit" && (
        <section className="pad drop-dare">
          <div>
            <h2>Provoacă un prieten</h2>
            <p>Scanează codul și primește exact cerințele tale.</p>
            <button type="button" className="text-btn" onClick={share}>{copied ? "Link copiat" : "Trimite linkul"}</button>
          </div>
          <QRCodeSVG value={link} level="M" marginSize={2} title="Link către provocare" />
        </section>
      )}

      <section className="pad">
        <h2>Răspunsurile tale</h2>
        <ol className="drop-list">
          {turns.map((t, i) => (
            <li key={i} style={{ "--g": gradeColors[t.mine.grade] } as React.CSSProperties}>
              <small>{t.prompt.text}</small>
              <b>{t.mine.answer || "Fără răspuns"}</b><span>{dropGrades[t.mine.grade].name}, {metres(dropGrades[t.mine.grade].points * 10)}</span>
              {t.mine.grade < 6 && <p>Aproape nimeni nu spune: {rareDrop(t.prompt.id).join(", ")}.</p>}
            </li>
          ))}
        </ol>
      </section>

      {run.mode === "clasic" && <section className="pad"><h2>Cele mai adânci căderi</h2><Depths name={pass.playerLabel} best={save.best} /></section>}
      <p className="demo-note">Demo: adversarii și clasamentul sunt inventați, iar răspunsurile se compară cu o listă fixă. Provocarea prin cod e reală.</p>
    </main>
  );
}

export function Depths({ name, best }: { name: string; best: number }) {
  const list = dropRanking(best ? { name, metres: best, me: true } : undefined).map((p, i) => ({ ...p, place: i + 1 }));
  const me = list.find((p) => p.me), shown = list.slice(0, 5);
  if (me && me.place > 5) shown.push(me);
  return (
    <ol className="board drop-board">
      {shown.map((p) => <li key={`${p.place}`} data-me={p.me || undefined} data-gap={p.place > 6 || undefined}><b>{p.place}</b><span>{p.name}{p.me && ", tu"}</span><span>{metres(p.metres)}</span></li>)}
    </ol>
  );
}

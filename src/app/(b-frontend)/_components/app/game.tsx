"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Artist, type GameResult, getGame, ranking, type Round, submitGame } from "../api";
import type { BandPass } from "./band";
import { updateFan } from "./fan-store";
import { bigNumber, fill, Led, signal } from "./led";
import { earn } from "./points";
import { Board, playerOf } from "./ranking";
import { inLight, Photo } from "./visuals";
import { tr } from "../i18n";
import "./game.css";

const LIMIT: Record<Round["kind"], number> = { tap: 10, side: 7, shake: 7, tune: 14, vote: 7 };
const ORDER: Record<Round["kind"], string> = { get tap() { return tr("Apasă", "Tap"); }, get side() { return tr("Înclină", "Tilt"); }, get shake() { return tr("Scutură", "Shake"); }, get tune() { return tr("Prinde postul", "Tune in"); }, get vote() { return tr("Alege", "Choose"); } };
const buzz = (ms: number) => navigator.vibrate?.(ms);

/** iPhone-ul cere voie pentru mișcare, doar la o apăsare. Fără voie, totul merge și cu degetul. */
function askMotion() {
  type Ask = { requestPermission?: () => Promise<string> };
  for (const name of ["DeviceOrientationEvent", "DeviceMotionEvent"]) {
    const event = (globalThis as unknown as Record<string, Ask | undefined>)[name];
    event?.requestPermission?.().catch(() => {});
  }
}

type Phase = "ready" | "count" | "play" | "sending" | "failed" | "done";

export function Game({ artist, pass }: { artist: Artist; pass: BandPass }) {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [phase, setPhase] = useState<Phase>("ready");
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const answers = useRef<Record<string, number>>({});
  const started = useRef(0);
  const seconds = useRef(0);

  useEffect(() => { getGame(artist.id).then(setRounds); }, [artist.id]);

  async function send() {
    setPhase("sending");
    try {
      const r = await submitGame(artist.id, answers.current, seconds.current);
      updateFan((f) => ({ results: { ...f.results, [artist.id]: r } }));
      earn(`joc-${artist.id}`, tr(`Joc ${artist.name}`, `Game ${artist.name}`), r.score);
      setResult(r);
      setPhase("done");
    } catch {
      setPhase("failed"); // răspunsurile rămân în memorie, pentru o nouă încercare
    }
  }

  function next(answer?: number) {
    const round = rounds[step];
    if ("id" in round) answers.current[round.id] = answer ?? -1;
    if (round.kind === "vote" && answer !== undefined) updateFan((f) => ({ votes: { ...f.votes, [artist.id]: round.options[answer] } }));
    if (step + 1 < rounds.length) return setStep(step + 1);
    seconds.current = Math.round((performance.now() - started.current) / 1000);
    void send();
  }

  const begin = useCallback(() => { started.current = performance.now(); setPhase("play"); }, []);

  if (phase === "done" && result) return <Done artist={artist} pass={pass} result={result} />;
  const round = rounds[step];
  return (
    <main className="fan game" data-kind={phase === "play" ? round.kind : "intro"} style={inLight(artist)}>
      <div className="game-photo"><Photo id={artist.id} eager /></div>
      <header className="game-top">
        <a href={`#jocuri/${artist.id}`}>{tr("Ieși", "Exit")}</a>
        {phase === "play" && <div className="game-steps" role="img" aria-label={tr(`Comanda ${step + 1} din ${rounds.length}`, `Command ${step + 1} of ${rounds.length}`)}>{rounds.map((_, i) => <i key={i} data-on={i <= step || undefined} />)}</div>}
      </header>

      {phase === "ready" && (
        <section className="game-ready game-start">
          <ul className="calls" aria-hidden="true">{[tr("Apasă", "Tap"), tr("Înclină", "Tilt"), tr("Scutură", "Shake"), tr("Prinde", "Tune"), tr("Alege", "Choose")].map((x) => <li key={x}>{x}</li>)}</ul>
          <h1>{tr("Cât de bine știi ", "How well do you know ")}{artist.name}?</h1>
          <p>{tr("Faci ce scrie pe ecran, cât mai repede. Opt comenzi, un minut, până la 50 p.", "Do what the screen says, as fast as you can. Eight commands, one minute, up to 50 p.")}</p>
          <button type="button" className="pad-btn" disabled={!rounds.length} onClick={() => { askMotion(); answers.current = {}; setPhase("count"); }}>
            <svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46" pathLength="60" /><circle r="46" pathLength="60" /></svg><b>Start</b>
          </button>
        </section>
      )}
      {phase === "count" && <Countdown onDone={begin} />}
      {phase === "play" && <Play key={step} round={round} artist={artist} onDone={next} />}
      {phase === "sending" && <section className="game-count" role="status"><p>{tr("Se numără punctele…", "Counting the points…")}</p></section>}
      {phase === "failed" && (
        <section className="game-ready" role="alert">
          <h1>{tr("Nu am putut trimite", "Couldn't send")}</h1><p>{tr("Răspunsurile tale sunt salvate. Încearcă din nou când ai semnal.", "Your answers are saved. Try again when you have signal.")}</p>
          <button type="button" className="btn" onClick={send}>{tr("Trimite din nou", "Send again")}</button>
        </section>
      )}
    </main>
  );
}

function Countdown({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    const t = setTimeout(() => (n > 1 ? setN(n - 1) : onDone()), 750);
    return () => clearTimeout(t);
  }, [n, onDone]);
  return <section className="game-count" role="status"><Led paint={bigNumber(String(n), 7)} live /><span className="sr-only">{n}</span></section>;
}

/** O comandă: ordinul mare, timpul și zona de joc. Se încheie o singură dată. */
function Play({ round, artist, onDone }: { round: Round; artist: Artist; onDone: (answer?: number) => void }) {
  const ended = useRef(false);
  const finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });
  const end = useCallback((answer?: number, delay = 0) => {
    if (ended.current) return;
    ended.current = true;
    buzz(25);
    setTimeout(() => finish.current(answer), delay);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => end(), LIMIT[round.kind] * 1000);
    return () => clearTimeout(t);
  }, [round.kind, end]);

  return (
    <section className="play">
      <div className="play-time" aria-hidden="true"><i style={{ animationDuration: `${LIMIT[round.kind]}s` }} /></div>
      <p className="play-order">{ORDER[round.kind]}</p>
      {round.kind === "tap" && <Tap round={round} end={end} />}
      {round.kind === "side" && <Side round={round} artist={artist} end={end} />}
      {round.kind === "shake" && <Shake end={end} />}
      {round.kind === "tune" && <Tune round={round} end={end} />}
      {round.kind === "vote" && <Vote round={round} end={end} />}
    </section>
  );
}

type End = (answer?: number, delay?: number) => void;
type Of<K extends Round["kind"]> = Extract<Round, { kind: K }>;

function Tap({ round, end }: { round: Of<"tap">; end: End }) {
  const [picked, setPicked] = useState<number>();
  return (
    <>
      <h1>{round.prompt}</h1>
      <div className="tap">
        {round.options.map((o, i) => (
          <button key={o} type="button" aria-pressed={picked === i} disabled={picked !== undefined} onClick={() => { setPicked(i); end(i, 320); }}>{o}</button>
        ))}
      </div>
    </>
  );
}

function Side({ round, artist, end }: { round: Of<"side">; artist: Artist; end: End }) {
  const [picked, setPicked] = useState<number>();
  const card = useRef<HTMLDivElement>(null);
  const pick = useCallback((i: number) => { setPicked(i); end(i, 320); }, [end]);

  useEffect(() => {
    let centred = false;
    const tilt = (e: DeviceOrientationEvent) => {
      const g = e.gamma ?? 0;
      if (Math.abs(g) < 14) centred = true; // telefonul trebuie ținut întâi drept
      card.current?.style.setProperty("--tilt", `${Math.max(-30, Math.min(30, g)) / 2}deg`);
      if (centred && Math.abs(g) > 30) { centred = false; pick(g > 0 ? 1 : 0); }
    };
    addEventListener("deviceorientation", tilt);
    return () => removeEventListener("deviceorientation", tilt);
  }, [pick]);

  return (
    <>
      <div className="side">
        <button type="button" aria-pressed={picked === 0} disabled={picked !== undefined} onClick={() => pick(0)}><b>{tr("Nu", "No")}</b>{tr("e altcineva", "it's someone else")}</button>
        <button type="button" aria-pressed={picked === 1} disabled={picked !== undefined} onClick={() => pick(1)}><b>{tr("Da", "Yes")}</b>e {artist.name}</button>
      </div>
      <div ref={card} className="side-card" data-go={picked}><div><Photo id={artist.id} sizes="18rem" /></div><small>{tr("Melodia e de la ", "Is this song by ")}{artist.name}?</small><h1>{round.song}</h1></div>
    </>
  );
}

const SHAKES = 14;
function Shake({ end }: { end: End }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let last = 0, before = 0;
    const move = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const force = Math.abs(a.x ?? 0) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0);
      if (before && Math.abs(force - before) > 11 && e.timeStamp - last > 90) { last = e.timeStamp; setN((x) => x + 1); }
      before = force;
    };
    addEventListener("devicemotion", move);
    return () => removeEventListener("devicemotion", move);
  }, []);
  useEffect(() => { if (n >= SHAKES) end(undefined, 250); }, [n, end]);
  return (
    <button type="button" className="shake" onClick={() => setN(n + 1)}>
      <Led paint={fill(Math.min(1, n / SHAKES))} cols={44} live />
      <h1>{n >= SHAKES ? tr("Aprins", "Lit") : tr("Aprinde peretele", "Light up the wall")}</h1>
      <small>{tr("Scutură telefonul sau apasă repede", "Shake the phone or tap fast")}</small>
    </button>
  );
}

const noise = (x: number) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Cu cât ești mai aproape de post, cu atât se citește mai bine titlul. */
function Tune({ round, end }: { round: Of<"tune">; end: End }) {
  const [value, setValue] = useState(round.freq > 98 ? 89 : 107);
  const [locked, setLocked] = useState(false);
  const far = Math.min(1, Math.abs(value - round.freq) / 7);
  const hit = Math.abs(value - round.freq) <= 0.45;

  useEffect(() => {
    if (!hit || locked) return;
    const t = setTimeout(() => { setLocked(true); end(undefined, 800); }, 450);
    return () => clearTimeout(t);
  }, [hit, locked, end]);

  const title = [...round.song].map((c, i) => (c === " " || hit || noise(i + 1) > far * 1.6 ? c : "#%/|=+*"[Math.floor(noise(i + value * 10) * 7)])).join("");
  return (
    <div className="tune" data-locked={locked || undefined}>
      <div className="tune-wall"><Led paint={signal(hit ? 0 : far + 0.12)} live /></div>
      <h1 aria-hidden={!hit}>{title}</h1>
      <p role="status">{locked ? tr("Ai prins postul", "You found the station") : tr("Trage până citești titlul clar", "Drag until the title is clear")}</p>
      <label>
        <output>{value.toFixed(1).replace(".", tr(",", "."))}</output>
        <input type="range" min={88} max={108} step={0.1} value={value} disabled={locked} aria-label={tr("Frecvența", "Frequency")} onChange={(e) => setValue(Number(e.target.value))} />
      </label>
    </div>
  );
}

function Vote({ round, end }: { round: Of<"vote">; end: End }) {
  const [picked, setPicked] = useState<number>();
  const shares = [round.split, 100 - round.split];
  return (
    <>
      <h1 className="sr-only">{tr("Ce vrei să auzi la bis?", "What do you want for the encore?")}</h1>
      <div className="vote" data-done={picked !== undefined || undefined}>
        {round.options.map((o, i) => (
          <button key={o} type="button" aria-pressed={picked === i} disabled={picked !== undefined} style={{ flexGrow: picked === undefined ? 50 : shares[i] }} onClick={() => { setPicked(i); end(i, 1300); }}>
            <span>{o}</span>{picked !== undefined && <b>{shares[i]}%</b>}
          </button>
        ))}
      </div>
      <p className="vote-ask">{tr("La bis, ce vrei să auzi?", "For the encore, what do you want to hear?")}</p>
    </>
  );
}

function Done({ artist, pass, result }: { artist: Artist; pass: BandPass; result: GameResult }) {
  const me = playerOf(pass, result);
  const list = ranking(artist.id, me);
  const place = list.findIndex((p) => p.me) + 1;
  return (
    <main className="fan game done" style={inLight(artist)}>
      <section className="done-top">
        <div className="done-photo"><Photo id={artist.id} eager /></div>
        <div className="done-wall" role="img" aria-label={tr(`${result.correct} din ${result.total}`, `${result.correct} of ${result.total}`)}><Led paint={bigNumber(`${result.correct}/${result.total}`, 3)} live /></div>
        <h1>{result.correct === result.total ? tr("Le știi pe toate", "You know them all") : result.won ? tr("Ai câștigat", "You won") : tr("Mai ascultă o dată", "Give it another listen")}</h1>
        <p>{tr("Locul ", "Place ")}{place}{tr(" din ", " of ")}{list.length}{tr(", în ", ", in ")}{result.seconds} {result.seconds >= 20 ? tr("de secunde", "seconds") : tr("secunde", "seconds")}{tr(". Afișul e în colecția ta.", ". The poster is in your collection.")}</p>
      </section>
      {result.won
        ? <a className="done-coupon" href="#eu/premii"><span><b>{artist.coupon.title}</b>{artist.coupon.where}</span><u>{tr("Vezi cuponul", "See the coupon")}</u></a>
        : <p className="done-coupon">{tr("Îți trebuiau trei răspunsuri corecte pentru cupon.", "You needed three right answers for the coupon.")}</p>}
      <section className="pad"><h2>{tr("Clasament", "Ranking")}</h2><Board artistId={artist.id} me={me} /></section>
      <div className="pad done-next">
        <a className="btn" href="#lumini">{tr("Aprinde telefonul cu publicul", "Light up your phone with the crowd")}</a>
        <a className="text-btn" href="#">{tr("Înapoi acasă", "Back home")}</a>
      </div>
    </main>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { RedemptionResult } from "@/lib/types";
import { ApiError, DEMO_BOOTH, demoCodes, isDemoCode, redeemReward, resetBoothDemo } from "../api";
import { Led } from "../app/led";
import { Scanner } from "../app/scanner";
import { Logo } from "../logo";
import { addCheck, clearChecks, findCheck, hour, savePin, useChecks, usePin } from "./booth-store";
import { bulbs, searching, sign } from "./signs";
import { tr } from "../i18n";
import { LangSwitch } from "../lang-root";
import { sv } from "../server-text";
import "../brand.css";
import "../app/fan-app.css";
import "./booth.css";

const badPin = (e: unknown) => e instanceof ApiError && e.code === "INVALID_PIN";
const refused = (e: unknown) => e instanceof ApiError && e.code === "VALIDATION_ERROR";

// Un sunet scurt, ca omul de la stand să știe fără să se uite. Pornește după prima atingere.
let audio: AudioContext | undefined;
const wake = () => { audio ??= globalThis.AudioContext ? new AudioContext() : undefined; void audio?.resume(); };
function ring(good: boolean) {
  navigator.vibrate?.(good ? 80 : [120, 80, 120]);
  if (audio?.state !== "running") return;
  for (const [i, hz] of (good ? [880, 1320] : [220, 165]).entries()) {
    const osc = audio.createOscillator(), vol = audio.createGain(), at = audio.currentTime + i * 0.13;
    osc.type = good ? "triangle" : "square";
    osc.frequency.value = hz;
    vol.gain.setValueAtTime(0.3, at);
    vol.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
    osc.connect(vol).connect(audio.destination);
    osc.start(at); osc.stop(at + 0.2);
  }
}

export function Booth() {
  const pin = usePin();
  const [why, setWhy] = useState("");
  if (pin === undefined) return <main className="fan booth" />;
  if (!pin) return <Gate why={why} onOpen={(p) => { setWhy(""); savePin(p); }} />;
  return <Desk pin={pin} onLock={(message) => { setWhy(message); savePin(null); }} />;
}

function Gate({ why, onOpen }: { why: string; onOpen: (pin: string) => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(why);
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const paint = useMemo(() => bulbs(pin.length, wrong), [pin.length, wrong]);

  async function open(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    wake();
    setBusy(true);
    setError("");
    try {
      // Contractul nu are o rută doar pentru PIN. Un cod care nu există nu schimbă nimic, dar spune dacă PIN-ul e bun.
      await redeemReward({ token: "verificare-pin", pin });
      onOpen(pin);
    } catch (err) {
      if (refused(err)) return onOpen(pin);
      setWrong(badPin(err));
      setError(badPin(err) ? tr("PIN greșit. Mai încearcă o dată.", "Wrong PIN. Try once more.") : tr("Nu am primit răspuns. Verifică semnalul și încearcă din nou.", "No answer. Check your signal and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="fan booth booth-gate">
      <header className="booth-top"><div className="fan-logo"><Logo /></div><LangSwitch /></header>
      <h1>{tr("Validează premii", "Validate prizes")}</h1>
      <p className="dim">{tr("Scrie PIN-ul standului. Îl ai de la organizator.", "Type the booth PIN. The organizer has it.")}</p>
      <form onSubmit={open}>
        <div className="booth-bulbs"><Led paint={paint} cols={66} /></div>
        <label htmlFor="pin">PIN</label>
        <input
          id="pin" type="password" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} required minLength={6} maxLength={64}
          value={pin} onChange={(e) => { setPin(e.target.value); setWrong(false); }} aria-invalid={wrong || undefined} aria-describedby="pin-error"
        />
        <p id="pin-error" className="booth-error" role="alert">{error}</p>
        <button className="btn" disabled={busy}>{busy ? tr("Verific", "Checking") : tr("Deschide standul", "Open the booth")}</button>
      </form>
      <div className="booth-demo-pin"><p>{tr("Vrei doar să vezi cum merge?", "Just want to see how it works?")}</p><button type="button" className="text-btn" onClick={() => { wake(); onOpen(DEMO_BOOTH); }}>{tr("Deschide standul de probă", "Open the practice booth")}</button></div>
    </main>
  );
}

type Shown = { result: RedemptionResult; before?: number; lost: boolean; practice: boolean };

function Desk({ pin, onLock }: { pin: string; onLock: (why: string) => void }) {
  const checks = useChecks(), demo = pin === DEMO_BOOTH;
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ token: string; text: string } | null>(null);
  const [camera, setCamera] = useState({ run: 0, error: "" });
  const [typed, setTyped] = useState("");
  const lock = useRef(false);
  const lost = useRef(new Set<string>()); // coduri trimise la care nu a venit răspunsul
  const last = useRef({ token: "", seen: 0, until: 0 });

  // Ecranul nu se stinge la stand. Când telefonul e deblocat, camera repornește, altfel pe iPhone rămâne înghețată.
  useEffect(() => {
    let held: WakeLockSentinel | undefined, gone = false;
    const hold = () => navigator.wakeLock?.request("screen").then((w) => { if (gone) void w.release(); else held = w; }).catch(() => {});
    const back = () => {
      if (document.visibilityState !== "visible") return;
      void hold();
      setCamera((c) => ({ run: c.run + 1, error: "" }));
    };
    void hold();
    document.addEventListener("visibilitychange", back);
    return () => { gone = true; document.removeEventListener("visibilitychange", back); void held?.release(); };
  }, []);

  async function check(raw: string) {
    const token = raw.trim();
    if (!token || lock.current) return;
    lock.current = true;
    last.current = { token, seen: performance.now(), until: performance.now() + 3000 };
    setBusy(true);
    setError(null);
    let result: RedemptionResult | undefined;
    const before = findCheck(token)?.at;
    try {
      result = await redeemReward({ token, pin });
    } catch (e) {
      if (badPin(e)) return onLock(tr("PIN-ul nu mai e valabil. Scrie-l pe cel nou, apoi scanează iar codul. Premiul nu a fost validat.", "The PIN is no longer valid. Type the new one, then scan the code again. The prize was not validated."));
      if (refused(e)) result = { status: "invalid", message: "", rewardTitle: null, ageRestricted: null };
    } finally {
      setBusy(false);
    }
    last.current.until = performance.now() + 3000;
    if (!result) {
      lost.current.add(token);
      lock.current = false;
      ring(false);
      return setError({ token, text: tr("Nu am primit răspuns. Nu da premiul încă.", "No answer. Don't hand over the prize yet.") });
    }
    if (result.status === "redeemed") addCheck(token, result.rewardTitle ?? tr("Premiu", "Prize"));
    ring(result.status === "redeemed");
    setTyped("");
    setShown({ result, before, lost: lost.current.delete(token) && result.status === "already_redeemed", practice: demo || isDemoCode(token) });
  }

  function onRead(text: string) {
    const token = text.trim(), now = performance.now(), l = last.current;
    if (token === l.token) {
      // Codul rămas în fața camerei nu se trimite iar. Trebuie luat și arătat din nou sau ținut trei secunde.
      const still = now - l.seen < 1200;
      l.seen = now;
      if (lock.current) { l.until = now + 3000; return; }
      if (still && now < l.until) return;
    }
    void check(token);
  }

  function next() {
    const now = performance.now();
    last.current.until = now + 3000;
    lock.current = false;
    setShown(null);
  }

  return (
    <main className="fan booth booth-desk">
      <div className="booth-live" inert={Boolean(shown)}>
        <section className="booth-camera" data-off={camera.error ? true : undefined}>
          <Led paint={searching} cols={44} live />
          {!camera.error && <Scanner key={camera.run} onRead={onRead} onError={(text) => setCamera((c) => ({ ...c, error: text }))} />}
          {!camera.error && <div className="finder" data-busy={busy || undefined} />}
          <header><div className="fan-logo"><Logo /></div><LangSwitch /><button type="button" className="booth-lock" onClick={() => onLock("")}>{demo ? tr("Ieși din probă", "Leave practice") : tr("Blochează", "Lock")}</button></header>
          {camera.error && (
            <div className="booth-off" role="alert">
              <p>{camera.error}</p>
              <button type="button" className="booth-lock" onClick={() => setCamera((c) => ({ run: c.run + 1, error: "" }))}>{tr("Pornește camera", "Start the camera")}</button>
            </div>
          )}
        </section>

        <section className="booth-form">
          <h1 aria-live="polite">{busy ? tr("Verific codul", "Checking the code") : camera.error ? tr("Scrie codul premiului", "Type the prize code") : tr("Scanează codul premiului", "Scan the prize code")}</h1>
          {demo && <p className="booth-practice">{tr("Stand de probă. Merg doar codurile din aplicația demo, iar premiile sunt fictive.", "Practice booth. Only codes from the demo app work, and the prizes are made up.")}</p>}
          {error && (
            <div className="booth-lost" role="alert">
              <p>{error.text}</p>
              <button type="button" onClick={() => { wake(); void check(error.token); }}>{tr("Trimite din nou", "Send again")}</button>
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); wake(); void check(typed); }}>
            <label htmlFor="cod">{tr("Cod scris de mână sau lipit", "Code typed or pasted")}</label>
            <div>
              <input id="cod" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={400} required enterKeyHint="go" />
              <button className="btn" disabled={busy}>{tr("Verifică", "Check")}</button>
            </div>
          </form>
          <details className="booth-log">
            <summary>{tr("Validate de pe acest telefon: ", "Validated on this phone: ")}{checks.length}</summary>
            {checks.length
              ? <ul>{checks.slice(0, 8).map((c) => <li key={c.token}><span>{c.title}</span><time>{hour(c.at)}</time></li>)}</ul>
              : <p className="dim">{tr("Aici apar premiile date din seara asta.", "Tonight's prizes show up here.")}</p>}
          </details>
          {demo && (
            <details className="booth-log">
              <summary>{tr("Coduri de probă", "Practice codes")}</summary>
              <p className="dim">{tr("Rezervă un premiu în aplicația fanului și scanează-i codul sau încearcă unul de aici. Codul bun apăsat a doua oară e deja folosit.", "Reserve a prize in the fan app and scan its code, or try one from here. Tap the valid code twice and it's already used.")}</p>
              <div className="booth-try">{demoCodes.map((d) => <button key={d.code} type="button" onClick={() => { wake(); void check(d.code); }}>{d.label}</button>)}</div>
              <button type="button" className="text-btn" onClick={() => { resetBoothDemo(); clearChecks(); }}>{tr("Ia proba de la capăt", "Start the practice over")}</button>
            </details>
          )}
        </section>
      </div>
      {shown && <Answer {...shown} onNext={next} />}
    </main>
  );
}

function Answer({ result, before, lost, practice, onNext }: Shown & { onNext: () => void }) {
  const { status, rewardTitle, ageRestricted } = result;
  const paint = useMemo(() => sign(status), [status]);
  const prize = rewardTitle ? sv(rewardTitle) : tr("Premiul", "The prize");
  const adult = status === "redeemed" && Boolean(ageRestricted);
  const text = {
    redeemed: { title: prize, lead: adult ? tr("Cod bun. Dă premiul doar dacă are 18 ani.", "Valid code. Hand over the prize only if they're 18 or older.") : tr("Cod bun. Dă premiul.", "Valid code. Hand over the prize.") },
    already_redeemed: {
      title: tr("Deja folosit", "Already used"),
      lead: before ? tr(`${prize}, validat aici la ${hour(before)}. Nu mai da premiul.`, `${prize}, validated here at ${hour(before)}. Don't hand over the prize again.`)
        : lost ? tr(`${prize}. Prima ta încercare a rămas fără răspuns, deci poate chiar tu l-ai validat. Dă premiul doar dacă e același om și nu l-a primit.`, `${prize}. Your first try got no answer, so you may have validated it yourself. Hand over the prize only if it's the same person and they didn't get it.`)
          : tr(`${prize}. Nu mai da premiul.`, `${prize}. Don't hand over the prize again.`),
    },
    expired: { title: tr("Cod expirat", "Code expired"), lead: tr(`${prize}. Nu da premiul.`, `${prize}. Don't hand over the prize.`) },
    invalid: { title: tr("Nu e un cod de premiu", "Not a prize code"), lead: tr("Cere codul din aplicație, nu brățara.", "Ask for the code in the app, not the wristband.") },
  }[status];

  return (
    <section className="booth-answer" data-kind={status} role="alertdialog" aria-modal="true" aria-labelledby="raspuns" aria-describedby="raspuns-text">
      <div className="booth-sign"><Led paint={paint} cols={46} live /></div>
      {adult && <p className="booth-adult">{tr("Verifică actul", "Check their ID")}</p>}
      <div className="booth-say">
        <h1 id="raspuns">{text.title}</h1>
        <p id="raspuns-text">{text.lead}</p>
        {practice && status !== "invalid" && <p className="booth-fake">{tr("Cod demo: premiul e fictiv.", "Demo code: the prize is made up.")}</p>}
        <button type="button" className="btn" autoFocus onClick={onNext}>{adult ? tr("Am verificat, următorul", "ID checked, next") : tr("Următorul", "Next")}</button>
      </div>
    </section>
  );
}

"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { PublicCampaign, SubmitGameResult } from "@/lib/types";
import { ApiError, DEMO_CAMPAIGN, getCampaign, isDemo, joinCampaign, recordVisit, resetCampaignDemo, submitAnswers } from "../api";
import { bigNumber, Led, signal } from "../app/led";
import { bulbs } from "../booth/signs";
import { Logo } from "../logo";
import { deviceId, type Game, saveGame, useGame } from "./quiz-store";
import { ticker } from "./ticker";
import "../brand.css";
import "../app/fan-app.css";
import "./quiz.css";

const codeOf = (e: unknown) => (e instanceof ApiError ? e.code : "");
const RETRY = 4000;
const points = (n: number) => `${n} ${n === 0 || n % 100 > 0 && n % 100 < 20 ? "" : "de "}puncte`;

/** Toată pagina fanului, pe o singură adresă. Ecranul se deduce din ce e salvat pe telefon. */
export function Quiz({ id }: { id: string }) {
  const game = useGame(id);
  const [note, setNote] = useState("");
  const visit = useRef<"no" | "sent" | "done">("no");

  // O vizită pe încărcare. Dacă nu a ajuns din cauza semnalului, se mai încearcă la intrarea în joc.
  const sendVisit = useEffectEvent(() => {
    if (visit.current !== "no") return;
    visit.current = "sent";
    recordVisit(id, deviceId()).then(() => { visit.current = "done"; }, () => { visit.current = "no"; });
  });
  useEffect(() => { sendVisit(); }, []);
  const joined = Boolean(game?.join);
  useEffect(() => { if (joined) sendVisit(); }, [joined]);

  if (!game) return <main className="fan quiz" />;
  const { join, answers, result } = game;
  if (result) return <Result id={id} result={result} campaign={game.campaign} />;
  if (!join) return <Landing id={id} saved={game.campaign} note={note} />;
  // Ultimul răspuns e deja pe telefon înainte să plece ceva pe rețea.
  if (join.questions.every((q) => answers[q.id] !== undefined)) {
    return <Sending id={id} join={join} answers={answers} onGone={(code) => { setNote(code === "CAMPAIGN_NOT_ACTIVE" ? "Jocul s-a oprit înainte să ajungă răspunsurile tale." : "Jocul s-a schimbat între timp. Ia-l de la capăt."); saveGame(id, { join: undefined, answers: {} }); }} />;
  }
  return <Questions id={id} join={join} answers={answers} />;
}

/* Intrarea ------------------------------------------------------------------ */

function Landing({ id, saved, note }: { id: string; saved?: PublicCampaign; note: string }) {
  const [campaign, setCampaign] = useState(saved);
  const [state, setState] = useState<"ok" | "slow" | "missing">("ok");
  const [joining, setJoining] = useState<"no" | "yes" | "slow">("no");
  const [round, setRound] = useState(0); // pornește din nou citirea când serverul spune că jocul e oprit
  const status = campaign?.status;

  // Citirea campaniei nu se numără ca vizită, deci se poate repeta până pornește jocul.
  useEffect(() => {
    let gone = false, timer = 0;
    const read = async () => {
      try {
        const c = await getCampaign(id);
        if (gone) return;
        setCampaign(c);
        setState("ok");
        saveGame(id, { campaign: c });
        if (c.status !== "active") timer = window.setTimeout(read, 8000);
      } catch (e) {
        if (gone) return;
        if (codeOf(e) === "NOT_FOUND" || codeOf(e) === "VALIDATION_ERROR") return setState("missing");
        setState("slow");
        timer = window.setTimeout(read, RETRY);
      }
    };
    void read();
    return () => { gone = true; clearTimeout(timer); };
  }, [id, round]);

  // „Joacă” se apasă o singură dată. Dacă semnalul pică, pagina încearcă singură mai departe.
  const trying = joining !== "no";
  useEffect(() => {
    if (!trying) return;
    let gone = false, timer = 0;
    const join = async () => {
      try {
        const j = await joinCampaign(id, deviceId());
        if (!gone) saveGame(id, { join: j, answers: {}, result: j.result ?? undefined });
      } catch (e) {
        if (gone) return;
        if (codeOf(e) === "CAMPAIGN_NOT_ACTIVE") { setJoining("no"); setCampaign((c) => c && { ...c, status: "paused" }); setRound((n) => n + 1); return; }
        if (codeOf(e) === "NOT_FOUND") return setState("missing");
        setJoining("slow");
        timer = window.setTimeout(join, RETRY);
      }
    };
    void join();
    return () => { gone = true; clearTimeout(timer); };
  }, [id, trying]);

  const sponsor = campaign?.sponsorName;
  const paint = useMemo(() => (sponsor ? ticker(sponsor) : signal(1)), [sponsor]);

  if (state === "missing") {
    return (
      <main className="fan quiz quiz-end">
        <div className="quiz-wall"><Led paint={signal(1)} cols={64} live /></div>
        <div className="pad">
          <h1>Jocul ăsta nu există</h1>
          <p>{isDemo(id) ? "În varianta demo, o campanie nouă se deschide doar în browserul în care a fost făcută." : "Scanează din nou codul de pe ecran sau de la stand."}</p>
          {isDemo(id) && <a className="btn" href={`/c/${DEMO_CAMPAIGN}`}>Deschide jocul demo</a>}
        </div>
      </main>
    );
  }

  const over = status === "completed", open = status === "active", left = campaign?.rewardsLeft;
  return (
    <main className="fan quiz quiz-in">
      <div className="quiz-wall"><Led paint={paint} cols={64} live /></div>
      <header className="fan-logo"><Logo /></header>
      {campaign ? (
        <div className="pad quiz-about">
          <h1>{campaign.name}</h1>
          <p>{campaign.description}</p>
          <dl>
            <div><dt>Premiul</dt><dd>{campaign.rewardTitle}</dd></div>
            {left !== null && <div><dt>{left ? "Au mai rămas" : "Stoc"}</dt><dd>{left || "Epuizat"}</dd></div>}
          </dl>
          <p>{campaign.instructions}{left === 0 && " Poți juca în continuare pentru clasament."}</p>
        </div>
      ) : <div className="pad quiz-about"><h1>Se deschide jocul</h1></div>}
      <div className="pad quiz-go">
        <InAppNote />
        <p role="status" className="quiz-note">
          {joining === "slow" || (!campaign && state === "slow") ? "Semnalul e slab. Încercăm din nou, nu închide pagina."
            : over ? "Jocul s-a terminat." : campaign && !open ? "Jocul nu e pornit acum. Pagina se deschide singură când începe." : note}
        </p>
        {!over && <button type="button" className="btn" disabled={!open || trying} onClick={() => setJoining("yes")}>{trying ? "Intri în joc" : "Joacă"}</button>}
        <small>Fără cont. Păstrăm doar un cod al telefonului, fără nume sau număr.{isDemo(id) && " Demo: brandul e un exemplu, nu partener, iar premiul e fictiv."}</small>
      </div>
    </main>
  );
}

/** Instagram, Facebook și TikTok deschid pagina în browserul lor, care uită codul premiului. */
function InAppNote() {
  return /Instagram|FBAN|FBAV|TikTok|musical_ly/i.test(navigator.userAgent)
    ? <p className="quiz-app">Deschide pagina în Safari sau Chrome, altfel poți pierde codul premiului.</p> : null;
}

/* Întrebările ---------------------------------------------------------------- */

function Questions({ id, join, answers }: { id: string; join: NonNullable<Game["join"]>; answers: Game["answers"] }) {
  const list = join.questions, done = list.filter((q) => answers[q.id] !== undefined).length;
  const [held, setHeld] = useState<string | null>(null); // întrebarea abia răspunsă mai rămâne o clipă
  const q = list.find((x) => x.id === held) ?? list.find((x) => answers[x.id] === undefined)!;
  const at = list.indexOf(q), picked = answers[q.id];
  const title = useRef<HTMLHeadingElement>(null);
  const paint = useMemo(() => bulbs(done, false, list.length), [done, list.length]);

  useEffect(() => { title.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [q.id]);
  useEffect(() => {
    if (!held) return;
    const t = setTimeout(() => setHeld(null), 650);
    return () => clearTimeout(t);
  }, [held]);

  function pick(option: number) {
    if (picked !== undefined) return;
    navigator.vibrate?.(25);
    setHeld(q.id);
    saveGame(id, { answers: { ...answers, [q.id]: option } });
  }

  return (
    <main className="fan quiz quiz-ask">
      <div className="quiz-bulbs" role="img" aria-label={`${done} din ${list.length} răspunsuri salvate`}><Led paint={paint} cols={66} /></div>
      <div className="pad quiz-line"><span>Întrebarea {at + 1} din {list.length}</span><b role="status">{picked !== undefined && "Salvat"}</b></div>
      <h1 ref={title} tabIndex={-1} className="pad">{q.prompt}</h1>
      <div className="pad quiz-options" key={q.id}>
        {q.options.map((o, i) => <button key={i} type="button" aria-pressed={picked === i} aria-disabled={picked !== undefined || undefined} onClick={() => pick(i)}>{o}</button>)}
      </div>
    </main>
  );
}

/* Trimiterea ----------------------------------------------------------------- */

function Sending({ id, join, answers, onGone }: { id: string; join: NonNullable<Game["join"]>; answers: Game["answers"]; onGone: (code: string) => void }) {
  const [slow, setSlow] = useState(false);
  const gone = useEffectEvent(onGone);
  const send = useEffectEvent(() => submitAnswers(join.sessionId, join.questions.map((q) => ({ questionId: q.id, selectedOptionIndex: answers[q.id] }))));
  const paint = useMemo(() => signal(slow ? 0.85 : 0), [slow]);

  // Serverul răspunde la fel de fiecare dată, deci repetarea e sigură și premiul nu se pierde.
  useEffect(() => {
    let closed = false, busy = false, timer = 0;
    const go = async () => {
      if (busy || closed) return;
      busy = true;
      clearTimeout(timer);
      try {
        const result = await send();
        saveGame(id, { result });
      } catch (e) {
        if (closed) return;
        if (["NOT_FOUND", "INVALID_ANSWERS", "VALIDATION_ERROR", "CAMPAIGN_NOT_ACTIVE"].includes(codeOf(e))) return gone(codeOf(e));
        setSlow(true);
        timer = window.setTimeout(go, RETRY);
      } finally { busy = false; }
    };
    void go();
    addEventListener("online", go);
    return () => { closed = true; clearTimeout(timer); removeEventListener("online", go); };
  }, [id]);

  return (
    <main className="fan quiz quiz-end">
      <div className="quiz-wall"><Led paint={paint} cols={64} live /></div>
      <div className="pad" role="status">
        <h1>{slow ? "Salvat, trimitem când ai semnal" : "Trimitem răspunsurile"}</h1>
        <p>{slow ? "Răspunsurile sunt pe telefonul tău. Dacă închizi pagina, deschide-o din nou de aici și pleacă singure." : "Durează o clipă."}</p>
      </div>
    </main>
  );
}

/* Rezultatul ------------------------------------------------------------------ */

function Result({ id, result, campaign }: { id: string; result: SubmitGameResult; campaign?: PublicCampaign }) {
  const { score, rank, playerLabel, rewardStatus, reward } = result;
  const [copied, setCopied] = useState("");
  const paint = useMemo(() => bigNumber(String(score), 2), [score]);
  const where = campaign ? `la standul ${campaign.sponsorName}` : "la stand";

  async function copy() {
    try { await navigator.clipboard.writeText(reward!.token); setCopied("Cod copiat."); } catch { setCopied("Nu am putut copia codul."); }
  }

  return (
    <main className="fan quiz quiz-result">
      <div className="quiz-wall" role="img" aria-label={points(score)}><Led paint={paint} cols={52} live /></div>
      <div className="pad">
        <h1>{playerLabel}</h1>
        <p>Locul {rank}, cu {points(score)}. Așa apari și pe ecranul mare.</p>
      </div>
      {reward ? (
        <section className="quiz-prize" aria-labelledby="premiu">
          <QRCodeSVG value={reward.token} level="M" marginSize={2} title="Codul premiului" />
          <div>
            <h2 id="premiu">{reward.title}</h2>
            <p>Arată codul {where}. Merge o singură dată, deci nu-l trimite nimănui.</p>
            {reward.ageRestricted && <p><strong>Doar de la 18 ani. Pregătește actul.</strong></p>}
            {reward.expiresAt && <p>Valabil până pe {new Date(reward.expiresAt).toLocaleString("ro-RO", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.</p>}
            <button type="button" className="text-btn" onClick={copy}>Copiază codul</button> <span role="status">{copied}</span>
          </div>
        </section>
      ) : (
        <section className="pad quiz-none">
          <h2>{rewardStatus === "out_of_stock" ? "Stoc epuizat" : "De data asta fără premiu"}</h2>
          <p>{rewardStatus === "out_of_stock" ? "Ai răspuns destul de bine, dar premiile s-au terminat. Locul din clasament rămâne al tău." : "Nu ai strâns destule puncte. Locul din clasament rămâne al tău."}</p>
        </section>
      )}
      {reward && <p className="pad quiz-keep">Codul rămâne pe telefonul ăsta. Dacă închizi pagina, scanează din nou același QR și îl vezi iar.</p>}
      {isDemo(id) && <button type="button" className="text-btn quiz-again" onClick={() => { resetCampaignDemo(id); saveGame(id, { join: undefined, answers: {}, result: undefined }); }}>Demo: joacă din nou</button>}
    </main>
  );
}

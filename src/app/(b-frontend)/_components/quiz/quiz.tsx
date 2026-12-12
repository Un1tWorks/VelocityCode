"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { PublicCampaign, SubmitGameResult } from "@/lib/types";
import { ApiError, DEMO_CAMPAIGN, getCampaign, isDemo, joinCampaign, recordVisit, resetCampaignDemo, submitAnswers } from "../api";
import { useBand } from "../app/band-store";
import { bigNumber, Led, signal } from "../app/led";
import { bulbs } from "../booth/signs";
import { Logo } from "../logo";
import { deviceId, type Game, saveGame, useGame } from "./quiz-store";
import { ticker } from "./ticker";
import { locale, tr } from "../i18n";
import { LangSwitch } from "../lang-root";
import { sv } from "../server-text";
import "../brand.css";
import "../app/fan-app.css";
import "./quiz.css";

const codeOf = (e: unknown) => (e instanceof ApiError ? e.code : "");
const RETRY = 4000;
const points = (n: number) => tr(`${n} ${n === 0 || n % 100 > 0 && n % 100 < 20 ? "" : "de "}puncte`, `${n} points`);

/** Vizitele trimise la încărcarea asta. Stă în afara componentei, ca schimbarea limbii să nu numere încă una. */
const visited = new Set<string>();

/** Toată pagina fanului, pe o singură adresă. Ecranul se deduce din ce e salvat pe telefon. */
export function Quiz({ id }: { id: string }) {
  const game = useGame(id);
  const [note, setNote] = useState("");

  // O vizită pe încărcare. Dacă nu a ajuns din cauza semnalului, se mai încearcă la intrarea în joc.
  const sendVisit = useEffectEvent(() => {
    if (visited.has(id)) return;
    visited.add(id);
    recordVisit(id, deviceId()).catch(() => { visited.delete(id); });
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
    return <Sending id={id} join={join} answers={answers} onGone={(code) => { setNote(code === "CAMPAIGN_NOT_ACTIVE" ? tr("Jocul s-a oprit înainte să ajungă răspunsurile tale.", "The game stopped before your answers arrived.") : tr("Jocul s-a schimbat între timp. Ia-l de la capăt.", "The game changed in the meantime. Start again.")); saveGame(id, { join: undefined, answers: {} }); }} />;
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
          <h1>{tr("Jocul ăsta nu există", "This game doesn't exist")}</h1>
          <p>{isDemo(id) ? tr("În varianta demo, o campanie nouă se deschide doar în browserul în care a fost făcută.", "In the demo, a new campaign only opens in the browser where it was made.") : tr("Scanează din nou codul de pe ecran sau de la stand.", "Scan the code on the screen or at the booth again.")}</p>
          {isDemo(id) && <a className="btn" href={`/c/${DEMO_CAMPAIGN}`}>{tr("Deschide jocul demo", "Open the demo game")}</a>}
        </div>
      </main>
    );
  }

  const over = status === "completed", open = status === "active", left = campaign?.rewardsLeft;
  return (
    <main className="fan quiz quiz-in">
      <div className="quiz-wall"><Led paint={paint} cols={64} live /></div>
      <header className="quiz-top"><span className="fan-logo"><Logo /></span><LangSwitch /></header>
      {campaign ? (
        <div className="pad quiz-about">
          <h1>{sv(campaign.name)}</h1>
          <p>{sv(campaign.description)}</p>
          <dl>
            <div><dt>{tr("Premiul", "Prize")}</dt><dd>{sv(campaign.rewardTitle)}</dd></div>
            {left !== null && <div><dt>{left ? tr("Au mai rămas", "Left") : tr("Stoc", "Stock")}</dt><dd>{left || tr("Epuizat", "All gone")}</dd></div>}
          </dl>
          <p>{sv(campaign.instructions)}{left === 0 && tr(" Poți juca în continuare pentru clasament.", " You can still play for the ranking.")}</p>
        </div>
      ) : <div className="pad quiz-about"><h1>{tr("Se deschide jocul", "Opening the game")}</h1></div>}
      <div className="pad quiz-go">
        <InAppNote />
        <p role="status" className="quiz-note">
          {joining === "slow" || (!campaign && state === "slow") ? tr("Semnalul e slab. Încercăm din nou, nu închide pagina.", "The signal is weak. We're trying again, don't close the page.")
            : over ? tr("Jocul s-a terminat.", "The game is over.") : campaign && !open ? tr("Jocul nu e pornit acum. Pagina se deschide singură când începe.", "The game isn't on right now. This page opens by itself when it starts.") : note}
        </p>
        {!over && <button type="button" className="btn" disabled={!open || trying} onClick={() => setJoining("yes")}>{trying ? tr("Intri în joc", "Joining the game") : tr("Joacă", "Play")}</button>}
        <BackToApp />
        <small>{tr("Fără cont. Păstrăm doar un cod al telefonului, fără nume sau număr.", "No account. We only keep a code for this phone, no name or number.")}{isDemo(id) && tr(" Demo: brandul e un exemplu, nu partener, iar premiul e fictiv.", " Demo: the brand is an example, not a partner, and the prize is made up.")}</small>
      </div>
    </main>
  );
}

/** Cine a venit din aplicație nu are buton de întoarcere în varianta instalată. */
function BackToApp() {
  const band = useBand();
  return band ? <a className="text-btn quiz-back" href="/app">{tr("Înapoi în aplicație", "Back to the app")}</a> : null;
}

/** Instagram, Facebook și TikTok deschid pagina în browserul lor, care uită codul premiului. */
function InAppNote() {
  return /Instagram|FBAN|FBAV|TikTok|musical_ly/i.test(navigator.userAgent)
    ? <p className="quiz-app">{tr("Deschide pagina în Safari sau Chrome, altfel poți pierde codul premiului.", "Open this page in Safari or Chrome, or you could lose your prize code.")}</p> : null;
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
      <div className="quiz-bulbs" role="img" aria-label={tr(`${done} din ${list.length} răspunsuri salvate`, `${done} of ${list.length} answers saved`)}><Led paint={paint} cols={66} /></div>
      <div className="pad quiz-line"><span>{tr("Întrebarea ", "Question ")}{at + 1}{tr(" din ", " of ")}{list.length}</span><b role="status">{picked !== undefined && tr("Salvat", "Saved")}</b></div>
      <h1 ref={title} tabIndex={-1} className="pad">{sv(q.prompt)}</h1>
      <div className="pad quiz-options" key={q.id}>
        {q.options.map((o, i) => <button key={i} type="button" aria-pressed={picked === i} aria-disabled={picked !== undefined || undefined} onClick={() => pick(i)}>{sv(o)}</button>)}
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
        <h1>{slow ? tr("Salvat, trimitem când ai semnal", "Saved, we'll send it when you have signal") : tr("Trimitem răspunsurile", "Sending your answers")}</h1>
        <p>{slow ? tr("Răspunsurile sunt pe telefonul tău. Dacă închizi pagina, deschide-o din nou de aici și pleacă singure.", "Your answers are on your phone. If you close the page, open it again here and they'll send by themselves.") : tr("Durează o clipă.", "Just a moment.")}</p>
      </div>
    </main>
  );
}

/* Rezultatul ------------------------------------------------------------------ */

function Result({ id, result, campaign }: { id: string; result: SubmitGameResult; campaign?: PublicCampaign }) {
  const { score, rank, playerLabel, rewardStatus, reward } = result;
  const [copied, setCopied] = useState("");
  const paint = useMemo(() => bigNumber(String(score), 2), [score]);
  const where = campaign ? tr(`la standul ${campaign.sponsorName}`, `at the ${campaign.sponsorName} booth`) : tr("la stand", "at the booth");

  async function copy() {
    try { await navigator.clipboard.writeText(reward!.token); setCopied(tr("Cod copiat.", "Code copied.")); } catch { setCopied(tr("Nu am putut copia codul.", "Couldn't copy the code.")); }
  }

  return (
    <main className="fan quiz quiz-result">
      <div className="quiz-wall" role="img" aria-label={points(score)}><Led paint={paint} cols={52} live /></div>
      <div className="pad">
        <h1>{playerLabel}</h1>
        <p>{tr("Locul ", "Place ")}{rank}{tr(", cu ", ", with ")}{points(score)}{tr(". Așa apari și pe ecranul mare.", ". This is how you appear on the big screen too.")}</p>
      </div>
      {reward ? (
        <section className="quiz-prize" aria-labelledby="premiu">
          <QRCodeSVG value={reward.token} level="M" marginSize={2} title={tr("Codul premiului", "Prize code")} />
          <div>
            <h2 id="premiu">{sv(reward.title)}</h2>
            <p>{tr("Arată codul ", "Show the code ")}{where}{tr(". Merge o singură dată, deci nu-l trimite nimănui.", ". It works only once, so don't send it to anyone.")}</p>
            {reward.ageRestricted && <p><strong>{tr("Doar de la 18 ani. Pregătește actul.", "18+ only. Have your ID ready.")}</strong></p>}
            {reward.expiresAt && <p>{tr("Valabil până pe ", "Valid until ")}{new Date(reward.expiresAt).toLocaleString(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.</p>}
            <button type="button" className="text-btn" onClick={copy}>{tr("Copiază codul", "Copy the code")}</button> <span role="status">{copied}</span>
          </div>
        </section>
      ) : (
        <section className="pad quiz-none">
          <h2>{rewardStatus === "out_of_stock" ? tr("Stoc epuizat", "Out of stock") : tr("De data asta fără premiu", "No prize this time")}</h2>
          <p>{rewardStatus === "out_of_stock" ? tr("Ai răspuns destul de bine, dar premiile s-au terminat. Locul din clasament rămâne al tău.", "You answered well enough, but the prizes ran out. You keep your place in the ranking.") : tr("Nu ai strâns destule puncte. Locul din clasament rămâne al tău.", "You didn't get enough points. You keep your place in the ranking.")}</p>
        </section>
      )}
      {reward && <p className="pad quiz-keep">{tr("Codul rămâne pe telefonul ăsta. Dacă închizi pagina, scanează din nou același QR și îl vezi iar.", "The code stays on this phone. If you close the page, scan the same QR again and you'll see it.")}</p>}
      <BackToApp />
      {isDemo(id) && <button type="button" className="text-btn quiz-again" onClick={() => { resetCampaignDemo(id); saveGame(id, { join: undefined, answers: {}, result: undefined }); }}>{tr("Demo: joacă din nou", "Demo: play again")}</button>}
    </main>
  );
}

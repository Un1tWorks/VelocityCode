"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { LeaderboardResult, PublicCampaign } from "@/lib/types";
import { ApiError, getCampaign, getLeaderboard, isDemo } from "../api";
import { bigNumber, Led, signal } from "../app/led";
import { Logo } from "../logo";
import { ticker } from "../quiz/ticker";
import { tr } from "../i18n";
import { LangSwitch } from "../lang-root";
import { sv } from "../server-text";
import "../brand.css";
import "./stage.css";

const EVERY = 3000;
const none = () => () => {};

type Show = { campaign: PublicCampaign; board: LeaderboardResult };

/** Întreabă la trei secunde. Dacă pică rețeaua, pe ecran rămâne ultimul clasament. Nu înregistrează vizite. */
function useShow(id: string) {
  const [show, setShow] = useState<Show | null>(null);
  const [missing, setMissing] = useState(false);
  const [fails, setFails] = useState(0);
  useEffect(() => {
    let gone = false, timer = 0;
    const read = async () => {
      try {
        const [campaign, board] = await Promise.all([getCampaign(id), getLeaderboard(id)]);
        if (gone) return;
        setShow({ campaign, board });
        setFails(0);
      } catch (e) {
        if (gone) return;
        if (e instanceof ApiError && e.code === "NOT_FOUND") return setMissing(true);
        setFails((n) => n + 1);
      }
      timer = window.setTimeout(read, EVERY);
    };
    void read();
    return () => { gone = true; clearTimeout(timer); };
  }, [id]);
  return { show, missing, lost: fails > 2 };
}

export function Stage({ id }: { id: string }) {
  const { show, missing, lost } = useShow(id);
  const root = useRef<HTMLElement>(null);
  const url = useSyncExternalStore(none, () => `${location.origin}/c/${id}`, () => "");

  // Ecranul nu se stinge cât e pornit.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined, gone = false;
    const hold = () => {
      if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((w) => { if (gone) void w.release(); else lock = w; }).catch(() => {});
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => { gone = true; document.removeEventListener("visibilitychange", hold); void lock?.release(); };
  }, []);

  if (missing || !show) {
    return (
      <main className="stage stage-wait" ref={root}>
        <Led paint={signal(missing ? 1 : 0.4)} cols={120} live />
        <h1>{missing ? tr("Campania asta nu există", "This campaign doesn't exist") : lost ? tr("Fără semnal. Încercăm din nou.", "No signal. Trying again.") : tr("Se aprinde ecranul", "The screen is lighting up")}</h1>
        {missing && <p>{isDemo(id) ? tr("În varianta demo, o campanie se vede doar în browserul în care a fost făcută.", "In the demo, a campaign only shows in the browser where it was made.") : tr("Verifică linkul din pagina organizatorului.", "Check the link on the organizer page.")}</p>}
      </main>
    );
  }

  const { campaign, board } = show, { status, rewardsLeft } = campaign;
  const over = status === "completed", winner = board.entries[0];
  return (
    <main className="stage" ref={root}>
      <Band sponsor={campaign.sponsorName} players={board.totalParticipants} />

      <section className="stage-join">
        {over ? (
          <div className="stage-winner">
            <p>{tr("Jocul s-a terminat", "The game is over")}</p>
            <h1>{winner ? winner.playerLabel : sv(campaign.name)}</h1>
            {winner && <p>{tr("a câștigat cu ", "won with ")}{winner.score} p</p>}
          </div>
        ) : (
          <>
            <div className="stage-qr">{url && <QRCodeSVG value={url} level="M" marginSize={3} bgColor="#ffffff" fgColor="#0b0912" title={tr("Cod QR pentru joc", "QR code for the game")} />}</div>
            <h1>{status === "active" ? tr("Scanează cu camera telefonului", "Scan with your phone camera") : tr("Scanează acum, începem imediat", "Scan now, we're about to start")}</h1>
            <p className="stage-url" data-long={url.length > 44 || undefined}>{url.replace(/^https?:\/\//, "")}</p>
          </>
        )}
      </section>

      <section className="stage-board" aria-labelledby="clasament">
        <header>
          <h2 id="clasament">{sv(campaign.name)}</h2>
          <p>
            {rewardsLeft === 0 && !over ? tr("Premiile s-au terminat, clasamentul merge mai departe", "The prizes are gone, the ranking goes on") : <>{tr("Premiul: ", "Prize: ")}{sv(campaign.rewardTitle).charAt(0).toLowerCase() + sv(campaign.rewardTitle).slice(1)}{rewardsLeft !== null && !over && <>. <b>{rewardsLeft === 1 ? tr("A mai rămas unul", "One left") : tr(`Au mai rămas ${rewardsLeft}`, `${rewardsLeft} left`)}</b></>}</>}
          </p>
        </header>
        <Board entries={board.entries} />
      </section>

      <footer>
        <span className="stage-logo"><Logo /></span>
        <span role="status">{lost ? tr("Fără semnal. Clasamentul se actualizează când revine.", "No signal. The ranking updates when it's back.") : isDemo(id) ? tr("Demo: brandul e un exemplu, nu partener, iar o parte dintre jucători sunt simulați.", "Demo: the brand is an example, not a partner, and some of the players are simulated.") : ""}</span>
        <LangSwitch />
        <FullScreen root={root} />
      </footer>
    </main>
  );
}

/** Banda LED de sus: sponsorul trece prin stânga, în dreapta e numărul de jucători. Aceeași mărime de LED în ambele. */
function Band({ sponsor, players }: { sponsor: string; players: number }) {
  const name = useMemo(() => ticker(sponsor), [sponsor]);
  const count = useMemo(() => bigNumber(String(players), players > 999 ? 1 : 2), [players]);
  return (
    <div className="stage-band">
      <div role="img" aria-label={sponsor}><Led paint={name} cols={112} live /></div>
      <div role="img" aria-label={tr(`${players} au intrat în joc`, `${players} joined the game`)}><Led paint={count} cols={48} live /></div>
      <p aria-hidden="true">{players === 1 ? tr("jucător a intrat", "player joined") : tr("au intrat în joc", "players joined")}</p>
    </div>
  );
}

/** Când cineva urcă, rândurile alunecă la locul lor. Cine abia a intrat se aprinde. */
function Board({ entries }: { entries: LeaderboardResult["entries"] }) {
  const list = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<string, number>());
  const seen = new Map<string, number>();
  const rows = entries.map((e) => {
    const n = seen.get(e.playerLabel) ?? 0; // două telefoane pot primi același nume
    seen.set(e.playerLabel, n + 1);
    return { ...e, key: `${e.playerLabel}/${e.score}/${n}` };
  });
  const order = rows.map((r) => r.key).join("|");

  useLayoutEffect(() => {
    const first = !tops.current.size, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, next = new Map<string, number>();
    for (const li of list.current?.children ?? []) {
      const row = li as HTMLElement, key = row.dataset.key!, was = tops.current.get(key);
      next.set(key, row.offsetTop);
      if (calm || first) continue;
      if (was === undefined) row.animate([{ backgroundColor: "#ff5a45", color: "#1c0710", translate: "4rem 0", opacity: 0 }, { backgroundColor: "#ff5a45", color: "#1c0710", translate: "0 0", opacity: 1, offset: 0.12 }, { backgroundColor: "#ff5a45", color: "#1c0710", offset: 0.8 }, {}], { duration: 4200, easing: "ease-out" });
      else if (was !== row.offsetTop) row.animate([{ translate: `0 ${was - row.offsetTop}px` }, { translate: "0 0" }], { duration: 700, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
    }
    tops.current = next;
  }, [order]);

  if (!rows.length) return <p className="stage-empty">{tr("Primul loc e liber. Scanează și intră pe listă.", "First place is open. Scan and get on the list.")}</p>;
  return (
    <ol ref={list}>
      {rows.map((r) => <li key={r.key} data-key={r.key}><b>{r.rank}</b><span>{r.playerLabel}</span><b>{r.score}</b></li>)}
    </ol>
  );
}

/** Butonul dispare pe ecran complet. Tasta F face același lucru. */
function FullScreen({ root }: { root: React.RefObject<HTMLElement | null> }) {
  const can = useSyncExternalStore(none, () => Boolean(document.fullscreenEnabled), () => false);
  const full = useSyncExternalStore(
    (l) => { document.addEventListener("fullscreenchange", l); return () => document.removeEventListener("fullscreenchange", l); },
    () => Boolean(document.fullscreenElement), () => false,
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "f" || e.ctrlKey || e.metaKey || e.altKey) return;
      void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())?.catch(() => {});
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [root]);
  if (!can || full) return null;
  return <button type="button" onClick={() => void root.current?.requestFullscreen().catch(() => {})}>{tr("Ecran complet (F)", "Full screen (F)")}</button>;
}

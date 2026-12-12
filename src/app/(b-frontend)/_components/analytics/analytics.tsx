"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CampaignStats, OrganizerOptions, PublicCampaign, SponsorReport } from "@/lib/types";
import { ApiError, getCampaign, getCampaigns, getReport, getStats, isDemo } from "../api";
import { add, Led, type Light, type Paint, rgb } from "../app/led";
import { Logo } from "../logo";
import { Feedback } from "./feedback";
import "../brand.css";
import "./analytics.css";

const EVERY = 5000;
type Show = { campaign: PublicCampaign; stats: CampaignStats };

/** Cifrele se împrospătează cât campania e deschisă. Dacă pică rețeaua, rămân ultimele. Nu înregistrează vizite. */
function useShow(id: string) {
  const [show, setShow] = useState<Show | null>(null);
  const [missing, setMissing] = useState(false);
  const [fails, setFails] = useState(0);
  useEffect(() => {
    let gone = false, timer = 0;
    const read = async () => {
      try {
        const [campaign, stats] = await Promise.all([getCampaign(id), getStats(id)]);
        if (gone) return;
        setShow({ campaign, stats });
        setFails(0);
        if (campaign.status === "completed") return;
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
  return { show, missing, lost: fails > 1 };
}

const num = (n: number) => n.toLocaleString("ro-RO");
const euro = (n: number) => `${n.toLocaleString("ro-RO", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })} euro`;
const part = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : null);

export function Analytics({ id }: { id: string }) {
  const { show, missing, lost } = useShow(id);
  const router = useRouter();
  const [list, setList] = useState<OrganizerOptions["campaigns"]>([]);
  useEffect(() => { getCampaigns(id).then((all) => setList(all.filter((c) => c.status !== "draft" || c.id === id)), () => {}); }, [id]);
  const fake = show?.stats.isSimulation;

  return (
    <div className="stats" data-sim={fake || undefined}>
      <header className="stats-top">
        <span className="stats-logo"><Logo /></span>
        {list.length > 1 && (
          <label>
            <span>Campania</span>
            <select value={id} onChange={(e) => router.push(`/analytics/${e.target.value}`)}>
              {list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
      </header>
      {fake && <p className="stats-sim"><strong>Simulare.</strong> Cifrele sunt inventate, ca să arate o zi mare de festival. Nu vin de la un eveniment real.</p>}
      {show ? <Numbers {...show} demo={isDemo(id)} lost={lost} /> : (
        <main className="stats-wait" role="status">
          <h1>{missing ? "Campania asta nu există" : lost ? "Serverul nu răspunde. Încercăm din nou." : "Se încarcă cifrele"}</h1>
          {missing && <p>Verifică linkul din pagina organizatorului.</p>}
        </main>
      )}
    </div>
  );
}

function Numbers({ campaign, stats: s, demo, lost }: Show & { demo: boolean; lost: boolean }) {
  const steps = [
    { label: "Au deschis jocul", n: s.campaignVisits, of: "" },
    { label: "Au intrat în joc", n: s.uniqueParticipants, of: "din cei care l-au deschis" },
    { label: "Au terminat întrebările", n: s.completedActivities, of: "din cei care au intrat" },
    { label: "Au câștigat un premiu", n: s.rewardsUnlocked, of: "din cei care au terminat" },
    { label: "Și-au ridicat premiul", n: s.verifiedRedemptions, of: "din cei care au câștigat" },
  ];
  const most = Math.max(1, ...steps.map((x) => x.n));
  const state = { draft: "nepornită", active: "pornită acum", paused: "în pauză", completed: "încheiată" }[campaign.status];
  const facts: [string, string][] = [
    ["Scorul mediu", `${num(s.averageScore)} puncte`],
    ["Premii rămase", s.rewardStockRemaining === null ? "Nelimitate" : num(s.rewardStockRemaining)],
    ["Au câștigat după ce s-a terminat stocul", num(s.rewardsOutOfStock)],
  ];

  return (
    <main>
      <section className="stats-head">
        <div>
          <h1>{campaign.name}</h1>
          <p>{campaign.sponsorName}, campanie {state}</p>
        </div>
        {s.costPerVerifiedRedemptionEur !== null && s.activationPriceEur !== null && (
          <p className="stats-cost"><strong>{euro(s.costPerVerifiedRedemptionEur)}</strong> pentru fiecare premiu ridicat la stand, din {euro(s.activationPriceEur)} plătiți</p>
        )}
      </section>

      <section aria-labelledby="drum">
        <h2 id="drum">De la telefon la stand</h2>
        <ol className="funnel">
          {steps.map((x, i) => <Step key={x.label} {...x} at={i} size={x.n / most} share={i ? part(x.n, steps[i - 1].n) : null} sim={s.isSimulation} />)}
        </ol>
        <p className="stats-proof">Un premiu ridicat arată că omul a ajuns la stand. Nu arată că a cumpărat ceva.</p>
        <p role="status" className="stats-live">
          {lost ? "Fără semnal. Vezi ultimele cifre primite." : campaign.status === "active" ? "Cifrele se actualizează singure." : ""}
          {demo && !s.isSimulation && " Demo: brandul e un exemplu, nu partener, iar o parte dintre jucători sunt simulați."}
        </p>
      </section>

      <dl className="stats-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <Report id={campaign.id} />
      <Feedback id={campaign.id} name={campaign.name} stats={s} over={campaign.status === "completed"} />
    </main>
  );
}

const CORAL = rgb("#ff5a45"), YELLOW = rgb("#ffc24b");
/** O bară din becuri. Ce e stins se vede slab, ca pierderea de la un pas la altul să se citească. */
const bar = (size: number, color: Light): Paint => (c, o) => add(o, color, size > 0 && c.i < Math.max(1, Math.round(size * c.cols)) ? 1 : 0.1);

function Step({ label, n, of, size, share, at, sim }: { label: string; n: number; of: string; size: number; share: string | null; at: number; sim: boolean }) {
  const paint = useMemo(() => bar(size, sim ? YELLOW : CORAL), [size, sim]);
  return (
    <li style={{ "--i": at } as React.CSSProperties}>
      <h3>{label}</h3>
      <b>{num(n)}</b>
      <div><Led paint={paint} cols={84} /></div>
      <p>{share && <><strong>{share}</strong> {of}</>}</p>
    </li>
  );
}

type Written = { report: SponsorReport; at: string };
function Report({ id }: { id: string }) {
  const [state, setState] = useState<"no" | "busy" | "failed">("no");
  const [done, setDone] = useState<Written | null>(null);
  const [copied, setCopied] = useState("");
  const title = useRef<HTMLHeadingElement>(null);

  async function write() {
    if (state === "busy") return;
    setState("busy");
    setCopied("");
    try {
      const report = await getReport(id);
      setDone({ report, at: new Date().toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" }) });
      setState("no");
      requestAnimationFrame(() => title.current?.focus());
    } catch { setState("failed"); }
  }
  async function copy({ summary, highlights, recommendations }: SponsorReport) {
    const text = [summary, "", "Ce a mers", ...highlights.map((x) => `- ${x}`), "", "Ce facem data viitoare", ...recommendations.map((x) => `- ${x}`)].join("\n");
    try { await navigator.clipboard.writeText(text); setCopied("Raport copiat."); } catch { setCopied("Nu am putut copia raportul."); }
  }

  const busy = state === "busy";
  return (
    <section className="report" aria-labelledby="raport" aria-busy={busy}>
      <div className="report-ask">
        <h2 id="raport" ref={title} tabIndex={-1}>Raport pentru sponsor</h2>
        <p>AI-ul îl scrie doar din cifrele de mai sus.</p>
        <button type="button" disabled={busy} onClick={write}>{busy ? "Scriu raportul…" : done ? "Scrie-l din nou" : "Scrie raportul"}</button>
        <p role="status">{busy ? "Durează până la 15 secunde." : state === "failed" ? "Nu am primit raportul. Încearcă din nou." : copied}</p>
      </div>
      {done && (
        <article data-old={busy || undefined}>
          <p className="report-lead">{done.report.summary}</p>
          <h3>Ce a mers</h3>
          <ul>{done.report.highlights.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Ce facem data viitoare</h3>
          <ul>{done.report.recommendations.map((x) => <li key={x}>{x}</li>)}</ul>
          <footer>
            <span>{done.report.source === "ai" ? `Scris de AI la ${done.at}.` : `Făcut din șablon la ${done.at}, fără AI.`} Cifrele sunt cele de la ora aceea.</span>
            <button type="button" onClick={() => copy(done.report)}>Copiază raportul</button>
          </footer>
        </article>
      )}
    </section>
  );
}

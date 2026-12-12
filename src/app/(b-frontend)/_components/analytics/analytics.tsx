"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CampaignStats, OrganizerOptions, PublicCampaign, SponsorReport } from "@/lib/types";
import { ApiError, getCampaign, getCampaigns, getReport, getStats, isDemo } from "../api";
import { add, Led, type Light, type Paint, rgb } from "../app/led";
import { Logo } from "../logo";
import { Feedback } from "./feedback";
import { locale, tr } from "../i18n";
import { LangSwitch } from "../lang-root";
import { sv } from "../server-text";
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

const num = (n: number) => n.toLocaleString(locale());
const euro = (n: number) => `${n.toLocaleString(locale(), { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })} euro`;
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
            <span>{tr("Campania", "Campaign")}</span>
            <select value={id} onChange={(e) => router.push(`/analytics/${e.target.value}`)}>
              {list.map((c) => <option key={c.id} value={c.id}>{sv(c.name)}</option>)}
            </select>
          </label>
        )}
        <LangSwitch />
      </header>
      {fake && <p className="stats-sim"><strong>{tr("Simulare.", "Simulation.")}</strong>{tr(" Cifrele sunt inventate, ca să arate o zi mare de festival. Nu vin de la un eveniment real.", " The numbers are made up to show a big festival day. They don't come from a real event.")}</p>}
      {show ? <Numbers {...show} demo={isDemo(id)} lost={lost} /> : (
        <main className="stats-wait" role="status">
          <h1>{missing ? tr("Campania asta nu există", "This campaign doesn't exist") : lost ? tr("Serverul nu răspunde. Încercăm din nou.", "The server isn't responding. Trying again.") : tr("Se încarcă cifrele", "Loading the numbers")}</h1>
          {missing && <p>{tr("Verifică linkul din pagina organizatorului.", "Check the link on the organizer page.")}</p>}
        </main>
      )}
    </div>
  );
}

function Numbers({ campaign, stats: s, demo, lost }: Show & { demo: boolean; lost: boolean }) {
  const steps = [
    { label: tr("Au deschis jocul", "Opened the game"), n: s.campaignVisits, of: "" },
    { label: tr("Au intrat în joc", "Joined the game"), n: s.uniqueParticipants, of: tr("din cei care l-au deschis", "of those who opened it") },
    { label: tr("Au terminat întrebările", "Finished the questions"), n: s.completedActivities, of: tr("din cei care au intrat", "of those who joined") },
    { label: tr("Au câștigat un premiu", "Won a prize"), n: s.rewardsUnlocked, of: tr("din cei care au terminat", "of those who finished") },
    { label: tr("Și-au ridicat premiul", "Picked up their prize"), n: s.verifiedRedemptions, of: tr("din cei care au câștigat", "of those who won") },
  ];
  const most = Math.max(1, ...steps.map((x) => x.n));
  const state = { draft: tr("nepornită", "not started"), active: tr("pornită acum", "live now"), paused: tr("în pauză", "paused"), completed: tr("încheiată", "finished") }[campaign.status];
  const facts: [string, string][] = [
    [tr("Scorul mediu", "Average score"), tr(`${num(s.averageScore)} puncte`, `${num(s.averageScore)} points`)],
    [tr("Premii rămase", "Prizes left"), s.rewardStockRemaining === null ? tr("Nelimitate", "Unlimited") : num(s.rewardStockRemaining)],
    [tr("Au câștigat după ce s-a terminat stocul", "Won after the stock ran out"), num(s.rewardsOutOfStock)],
  ];

  return (
    <main>
      <section className="stats-head">
        <div>
          <h1>{sv(campaign.name)}</h1>
          <p>{campaign.sponsorName}{tr(", campanie ", ", campaign ")}{state}</p>
        </div>
        {s.costPerVerifiedRedemptionEur !== null && s.activationPriceEur !== null && (
          <p className="stats-cost"><strong>{euro(s.costPerVerifiedRedemptionEur)}</strong>{tr(" pentru fiecare premiu ridicat la stand, din ", " for each prize picked up at the booth, out of ")}{euro(s.activationPriceEur)}{tr(" plătiți", " paid")}</p>
        )}
      </section>

      <section aria-labelledby="drum">
        <h2 id="drum">{tr("De la telefon la stand", "From the phone to the booth")}</h2>
        <ol className="funnel">
          {steps.map((x, i) => <Step key={x.label} {...x} at={i} size={x.n / most} share={i ? part(x.n, steps[i - 1].n) : null} sim={s.isSimulation} />)}
        </ol>
        <p className="stats-proof">{tr("Un premiu ridicat arată că omul a ajuns la stand. Nu arată că a cumpărat ceva.", "A prize that was picked up shows the person reached the booth. It doesn't show they bought anything.")}</p>
        <p role="status" className="stats-live">
          {lost ? tr("Fără semnal. Vezi ultimele cifre primite.", "No signal. These are the last numbers received.") : campaign.status === "active" ? tr("Cifrele se actualizează singure.", "The numbers update on their own.") : ""}
          {demo && !s.isSimulation && tr(" Demo: brandul e un exemplu, nu partener, iar o parte dintre jucători sunt simulați.", " Demo: the brand is an example, not a partner, and some of the players are simulated.")}
        </p>
      </section>

      <dl className="stats-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <Report id={campaign.id} />
      <Feedback id={campaign.id} name={sv(campaign.name)} stats={s} over={campaign.status === "completed"} />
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
      setDone({ report: { ...report, summary: sv(report.summary), highlights: report.highlights.map(sv), recommendations: report.recommendations.map(sv) }, at: new Date().toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) });
      setState("no");
      requestAnimationFrame(() => title.current?.focus());
    } catch { setState("failed"); }
  }
  async function copy({ summary, highlights, recommendations }: SponsorReport) {
    const text = [summary, "", tr("Ce a mers", "What worked"), ...highlights.map((x) => `- ${x}`), "", tr("Ce facem data viitoare", "What to do next time"), ...recommendations.map((x) => `- ${x}`)].join("\n");
    try { await navigator.clipboard.writeText(text); setCopied(tr("Raport copiat.", "Report copied.")); } catch { setCopied(tr("Nu am putut copia raportul.", "Couldn't copy the report.")); }
  }

  const busy = state === "busy";
  return (
    <section className="report" aria-labelledby="raport" aria-busy={busy}>
      <div className="report-ask">
        <h2 id="raport" ref={title} tabIndex={-1}>{tr("Raport pentru sponsor", "Report for the sponsor")}</h2>
        <p>{tr("AI-ul îl scrie doar din cifrele de mai sus.", "The AI writes it only from the numbers above.")}</p>
        <button type="button" disabled={busy} onClick={write}>{busy ? tr("Scriu raportul…", "Writing the report…") : done ? tr("Scrie-l din nou", "Write it again") : tr("Scrie raportul", "Write the report")}</button>
        <p role="status">{busy ? tr("Durează până la 15 secunde.", "Takes up to 15 seconds.") : state === "failed" ? tr("Nu am primit raportul. Încearcă din nou.", "The report didn't arrive. Try again.") : copied}</p>
      </div>
      {done && (
        <article data-old={busy || undefined}>
          <p className="report-lead">{done.report.summary}</p>
          <h3>{tr("Ce a mers", "What worked")}</h3>
          <ul>{done.report.highlights.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>{tr("Ce facem data viitoare", "What to do next time")}</h3>
          <ul>{done.report.recommendations.map((x) => <li key={x}>{x}</li>)}</ul>
          <footer>
            <span>{done.report.source === "ai" ? tr(`Scris de AI la ${done.at}.`, `Written by AI at ${done.at}.`) : tr(`Făcut din șablon la ${done.at}, fără AI.`, `Made from a template at ${done.at}, without AI.`)}{tr(" Cifrele sunt cele de la ora aceea.", " The numbers are from that time.")}</span>
            <button type="button" onClick={() => copy(done.report)}>{tr("Copiază raportul", "Copy the report")}</button>
          </footer>
        </article>
      )}
    </section>
  );
}

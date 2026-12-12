"use client";

import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { type Artist, artists, offerById, ranking } from "../api";
import type { BandPass } from "./band";
import { saveBand } from "./band-store";
import { metres } from "./drop";
import { clock, type Fan, resetFan, updateFan, useSeconds } from "./fan-store";
import { InstallButton, InstallSheet } from "./install";
import { Led } from "./led";
import { balance, claim, claimed, earned, type Mission, missionsOf, orderState, points, rankOf, ranks } from "./points";
import { playerOf } from "./ranking";
import { mask, toStage } from "./sprites";
import { Prize, Waiting } from "./stands";
import { inLight, Photo } from "./visuals";
import { Wristband } from "./wristband";
import { locale, tr } from "../i18n";
import { LangSwitch } from "../lang-root";

const views = { get misiuni() { return tr("Misiuni", "Missions"); }, get premii() { return tr("Premii", "Prizes"); }, get seara() { return tr("Seara mea", "My night"); } };
type View = keyof typeof views;

export function Me({ pass, fan, next, start, onScan }: { pass: BandPass; fan: Fan; next: Artist; start?: string; onScan: () => void }) {
  const now = useSeconds(), have = balance(fan, now), all = earned(fan);
  const [view, setView] = useState<View>(start && start in views ? (start as View) : "misiuni");
  const { i, rank, next: above, way } = rankOf(all);
  const look = ranks[Math.min(fan.look, i)];
  const face = mask(pass.playerLabel, look.color, 2, 0.46);
  const road = toStage(way, look.color);
  const band = useRef<HTMLDialogElement>(null);
  return (
    <div className="me" style={{ "--a": look.color } as React.CSSProperties}>
      <section className="me-top">
        <Led paint={face} cols={50} live />
        <div className="me-name"><h1>{pass.name}</h1><p>{pass.playerLabel}{tr(", în ", ", on the ")}{pass.team === "left" ? tr("stânga", "left") : tr("dreapta", "right")}{tr(" scenei", " of the stage")}</p></div>
      </section>

      <div className="pad me-sum">
        <p><b key={have}>{have}</b> {points(have).replace(/^\d+ /, "")}{tr(" de cheltuit", " to spend")}</p>
        {have < 20 ? <a className="btn" href="#drop">{tr("Joacă Drop, aduce până la 70 p", "Play Drop, worth up to 70 p")}</a> : <a className="btn" href="#standuri">{tr("Mergi la standuri", "Go to the booths")}</a>}
      </div>
      <Waiting fan={fan} />

      <section className="me-road">
        <div className="pad line"><h2>{rank.name}</h2><span>{above ? tr(`${above.name}, încă ${above.from - all} p`, `${above.name}, ${above.from - all} p to go`) : tr("Mai sus de atât nu se poate", "It doesn't get higher than this")}</span></div>
        <div className="me-led" role="img" aria-label={tr(`Locul ${i + 1} din ${ranks.length} până la scenă`, `Step ${i + 1} of ${ranks.length} to the stage`)}><Led paint={road} cols={60} live /></div>
        <div className="pad me-looks" role="group" aria-label={tr("Culoarea măștii", "Mask colour")}>
          <p>{tr("Culoarea măștii", "Mask colour")}</p>
          {ranks.map((r, n) => (
            <button key={r.name} type="button" disabled={n > i} aria-pressed={r === look} aria-label={n > i ? tr(`Se deschide la ${r.name}`, `Unlocks at: ${r.name}`) : r.name} style={{ "--c": r.color } as React.CSSProperties} onClick={() => updateFan(() => ({ look: n }))}><i /></button>
          ))}
        </div>
      </section>

      <button type="button" className="pass-band" onClick={() => band.current?.showModal()} aria-label={tr("Arată brățara mare", "Show the wristband full size")}>
        <Wristband code={pass.code} label={pass.access} color={pass.festival.color} ink={pass.festival.ink} />
      </button>
      <p className="pad dim me-gate">{tr("Intri pe la ", "You enter through ")}{pass.gate}{tr(". Apasă pe brățară ca să o arăți la intrare.", ". Tap the wristband to show it at the entrance.")}</p>

      <div className="segments" role="group" aria-label={tr("Profilul tău", "Your profile")}>
        {(Object.keys(views) as View[]).map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{views[v]}</button>)}
      </div>
      {view === "misiuni" ? <Missions list={missionsOf(fan, next)} fan={fan} /> : view === "premii" ? <Prizes fan={fan} now={now} /> : <Night pass={pass} fan={fan} now={now} />}

      <Settings onScan={onScan} />
      <dialog ref={band} className="sheet" aria-labelledby="bratara">
        <div className="sheet-in band-big">
          <h2 id="bratara">{tr("Brățara ", "Wristband ")}{pass.access}</h2>
          <QRCodeSVG value={`${location.origin}/app?b=${encodeURIComponent(pass.code)}`} level="M" marginSize={0} title={tr(`Codul brățării ${pass.code}`, `Wristband code ${pass.code}`)} />
          <p><b>{pass.code}</b>{pass.festival.name}, {pass.gate}</p>
          <div className="sheet-foot"><button type="button" onClick={() => band.current?.close()}>{tr("Închide", "Close")}</button></div>
        </div>
      </dialog>
    </div>
  );
}

function Missions({ list, fan }: { list: Mission[]; fan: Fan }) {
  const rank = (m: Mission) => (claimed(fan, m) ? 2 : m.have >= m.need ? 0 : 1);
  const left = list.filter((m) => !claimed(fan, m)).reduce((s, m) => s + m.points, 0);
  return (
    <section className="pad me-part">
      <p className="dim">{left ? tr(`Mai ai ${points(left)} de luat din misiuni. Jocurile aduc separat.`, `${points(left)} left to earn from missions. Games count separately.`) : tr("Le-ai făcut pe toate. Mai aduc puncte jocurile.", "You've done them all. Games still earn points.")}</p>
      <ul className="missions">
        {[...list].sort((x, y) => rank(x) - rank(y)).map((m) => {
          const done = rank(m), n = Math.min(m.have, m.need), show = (v: number) => v.toLocaleString(locale());
          return (
            <li key={m.id} data-state={["gata", "drum", "luat"][done]}>
              <div>
                <b>{m.text}</b>
                {done === 1 && m.need > 1 && <><i style={{ "--p": n / m.need } as React.CSSProperties} /><small>{show(n)}{tr(" din ", " of ")}{show(m.need)}{m.unit}</small></>}
              </div>
              {done === 0
                ? <button type="button" className="btn" onClick={() => { claim(m); navigator.vibrate?.(30); }} aria-label={tr(`Ia ${points(m.points)}: ${m.text}`, `Collect ${points(m.points)}: ${m.text}`)}>+{m.points} p</button>
                : done === 1 ? <a href={m.to}>{m.points} p</a> : <span>{tr("Ai luat ", "Collected ")}{m.points} p</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Prizes({ fan, now }: { fan: Fan; now: number }) {
  const coupons = artists.filter((x) => fan.results[x.id]?.won);
  const old = fan.orders.filter((o) => orderState(o, now) !== "activ");
  return (
    <>
      <section className="pad me-part">
        <h2>{tr("De la standuri", "From the booths")}</h2>
        {old.length ? (
          <ul className="got">
            {old.map((o) => {
              const { offer, stand } = offerById(o.offer), ok = !!o.done;
              return <li key={o.id} data-off={!ok || undefined}><span><Prize art={offer.art} cans={offer.cans} color={stand.a} cols={17} /></span><div><b>{offer.name}</b><small>{ok ? tr(`Ridicat de la ${stand.brand}`, `Picked up from ${stand.brand}`) : tr("A expirat, punctele s-au întors", "Expired, the points came back")}</small></div><span>{ok ? `${o.price} p` : "0 p"}</span></li>;
            })}
          </ul>
        ) : <p className="dim">{tr("Aici apar lucrurile ridicate cu puncte. ", "Things you picked up with points show up here. ")}<a href="#standuri">{tr("Vezi ce poți lua", "See what you can get")}</a></p>}
      </section>
      <section className="pad">
        <h2>{tr("Cupoane din jocuri", "Coupons from games")}</h2>
        {coupons.length ? coupons.map((x) => (
          <article key={x.id} className="coupon">
            <Photo id={x.id} />
            <div><h3>{x.coupon.title}</h3><p>{x.coupon.where}</p><small>{tr("Câștigat la ", "Won at ")}{x.name}{tr(". Demo, nu se poate folosi.", ". Demo, can't be used.")}</small></div>
            <div className="coupon-qr"><QRCodeSVG value={fan.results[x.id].code} level="M" marginSize={2} title={tr(`Cuponul ${fan.results[x.id].code}`, `Coupon ${fan.results[x.id].code}`)} /></div>
          </article>
        )) : <p className="dim">{tr("Răspunzi corect la trei din cinci întrebări despre un artist și primești un premiu fără să dai puncte. ", "Get three of five questions about an artist right and you win a prize without spending points. ")}<a href="#jocuri">{tr("Joacă", "Play")}</a></p>}
      </section>
    </>
  );
}

function Night({ pass, fan, now }: { pass: BandPass; fan: Fan; now: number }) {
  const played = artists.filter((x) => fan.results[x.id]);
  const best = played.length ? Math.min(...played.map((x) => ranking(x.id, playerOf(pass, fan.results[x.id])).findIndex((p) => p.me) + 1)) : null;
  const all = earned(fan), gone = all - balance(fan, now);
  const facts: [string, string | number][] = [
    [tr("Puncte strânse", "Points earned"), all], [tr("Date la standuri", "Spent at booths"), gone],
    [tr("Record în Drop", "Drop record"), fan.drop.best ? metres(fan.drop.best) : tr("Nejucat", "Not played")], [tr("Punctaj 1 la 1", "1 on 1 rating"), fan.drop.rating],
    [tr("Cel mai bun loc", "Best place"), best ?? tr("Încă niciunul", "None yet")], [tr("Concerte salvate", "Saved concerts"), fan.saved.length],
  ];
  return (
    <>
      <dl className="pad me-part me-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <section className="pad">
        <h2>{tr("Colecția serii", "Tonight's collection")}</h2>
        <p className="dim">{played.length}{tr(" din ", " of ")}{artists.length}{tr(". Primești afișul fiecărui artist la care ai jucat.", ". You get the poster of every artist whose game you play.")}</p>
        <ul className="stamps">
          {artists.map((x) => {
            const r = fan.results[x.id];
            return (
              <li key={x.id} data-on={!!r || undefined} style={inLight(x)}>
                <a href={r ? `#artist/${x.id}` : `#joc/${x.id}`}>
                  <Photo id={x.id} sizes="10rem" /><b>{x.name}<small>{r ? tr(`${r.correct} din ${r.total}`, `${r.correct} of ${r.total}`) : tr("Joacă", "Play")}</small></b>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="pad">
        <h2>{tr("De unde ai puncte", "Where your points came from")}</h2>
        {fan.log.length ? (
          <ol className="log">
            {fan.log.map((e, n) => ({ ...e, n })).reverse().map((e) => <li key={e.n}><time>{clock(e.minute)}</time><span>{e.text}</span><b>+{e.points}</b></li>)}
          </ol>
        ) : <p className="dim">{tr("Încă de nicăieri. Prima misiune e deja gata, ia-ți punctele.", "Nowhere yet. The first mission is already done, collect your points.")}</p>}
      </section>
    </>
  );
}

function Settings({ onScan }: { onScan: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const wipe = useRef<HTMLDialogElement>(null);
  return (
    <>
      <section className="pad me-more">
        <button type="button" className="text-btn" onClick={onScan}>{tr("Scanează altă brățară", "Scan another wristband")}</button>
        <LangSwitch className="text-btn" full />
        <InstallButton className="text-btn" sheet={sheet} />
        <button type="button" className="text-btn" onClick={() => wipe.current?.showModal()}>{tr("Șterge datele de pe telefon", "Delete the data on this phone")}</button>
      </section>
      <p className="demo-note">{tr("Demo: punctele și premiile stau doar pe acest telefon.", "Demo: points and prizes stay on this phone only.")}</p>
      <InstallSheet ref={sheet} />
      <dialog ref={wipe} className="sheet" aria-labelledby="sterge">
        <div className="sheet-in">
          <h2 id="sterge">{tr("Ștergi tot?", "Delete everything?")}</h2>
          <p>{tr("Pierzi punctele, premiile și afișele de pe acest telefon.", "You lose the points, prizes and posters on this phone.")}</p>
          <div className="sheet-foot">
            <button type="button" onClick={() => { location.hash = ""; resetFan(); saveBand(null); }}>{tr("Șterge", "Delete")}</button>
            <button type="button" onClick={() => wipe.current?.close()}>{tr("Păstrează", "Keep")}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

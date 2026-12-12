"use client";

import { QRCodeSVG } from "qrcode.react";
import { memo, useMemo, useState } from "react";
import { type Artist, type CanId, HOLD, type Offer, offerById, type Stand, standOf, stands } from "../api";
import { ticker } from "../quiz/ticker";
import { type Fan, type Order, useSeconds } from "./fan-store";
import { bigNumber, Led } from "./led";
import { balance, cancel, orderState, pickUp, points, reserve, taken } from "./points";
import { type Art, glow, prize } from "./sprites";
import { BrandNote, Can, Icon } from "./visuals";
import "./stands.css";

const light = (color: string) => ({ "--s": color }) as React.CSSProperties;
const minutes = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const small = (s: string) => s[0].toLowerCase() + s.slice(1);

/** Premiul: poza produsului pe peretele LED sau, fără poză, desenul din LED-uri. `memo`, ca pereții să nu se redeseneze la fiecare secundă. */
export const Prize = memo(function Prize({ art, color, cans, cols = 19, scale = 1, at = 0.5, live = false }: { art: Art; color: string; cans?: CanId[]; cols?: number; scale?: number; at?: number; live?: boolean }) {
  const paint = useMemo(() => (cans ? glow(color) : prize(art, color, scale, at)), [art, color, cans, scale, at]);
  return <><Led paint={paint} cols={cols} live={live} />{cans && <span className="cans">{cans.map((id, i) => <Can key={i} id={id} sizes={live ? "8rem" : "4rem"} />)}</span>}</>;
});

/** Ce își permite acum și nu a luat deja. */
export const canGet = (fan: Fan, stand: Stand, now: number) => {
  const have = balance(fan, now);
  return stand.offers.filter((o) => o.price <= have && !taken(fan, o.id, now));
};
const standsFor = (fan: Fan, now: number) => stands.filter((s) => canGet(fan, s, now).length);

function Tile({ offer, stand, fan, now, brand }: { brand?: boolean; offer: Offer; stand: Stand; fan: Fan; now: number }) {
  const mine = taken(fan, offer.id, now), short = offer.price - balance(fan, now);
  return (
    <a className="tile" href={`#stand/${stand.id}/${offer.id}`} style={light(stand.a)} data-far={(!mine && short > 0) || undefined}>
      <span><Prize art={offer.art} cans={offer.cans} color={stand.a} /></span>
      {brand && !offer.name.includes(stand.brand) && <em>{stand.brand}</em>}
      <b>{offer.name}</b>
      <small>{mine ? (mine.done ? "L-ai luat" : "Te așteaptă") : short > 0 ? `Încă ${short} p` : `${offer.price} p`}</small>
    </a>
  );
}

/** Banda cu premii pentru Acasă: întâi ce își permite, apoi ce e aproape. */
export function Shelf({ fan }: { fan: Fan }) {
  const now = useSeconds(), have = balance(fan, now);
  const list = stands.flatMap((stand) => stand.offers.map((offer) => ({ stand, offer })))
    .filter((x) => !taken(fan, x.offer.id, now))
    .sort((x, y) => Number(y.offer.price <= have) - Number(x.offer.price <= have) || (x.offer.price <= have ? y.offer.price - x.offer.price : x.offer.price - y.offer.price));
  return <div className="shelf">{list.slice(0, 7).map((x) => <Tile key={x.offer.id} {...x} brand fan={fan} now={now} />)}</div>;
}

/** Sponsorul unui concert: numele lui trece pe perete, cu produsul în față. Spunem mereu că e publicitate. */
export function Sponsor({ artist }: { artist: Artist }) {
  const stand = standOf(artist.coupon.brand), offer = stand.offers[0];
  const wall = useMemo(() => ticker(stand.brand.toUpperCase(), stand.a), [stand]);
  return (
    <section className="sponsor" style={light(stand.a)}>
      <a href={`#stand/${stand.id}/${offer.id}`}>
        <span className="sponsor-wall"><Led paint={wall} cols={72} live />{offer.cans && <span className="cans"><Can id={offer.cans[0]} /></span>}</span>
        <span className="pad sponsor-text">
          <b>{artist.name} cântă cu {stand.brand}</b>
          <span>{offer.name}, {offer.price} p. {stand.where}.</span>
          <small>Publicitate</small><u>Vezi standul</u>
        </span>
      </a>
    </section>
  );
}

/** Rezervările care așteaptă la stand. */
export function Waiting({ fan }: { fan: Fan }) {
  const now = useSeconds();
  return fan.orders.filter((o) => orderState(o, now) === "activ").map((o) => {
    const { offer, stand } = offerById(o.offer);
    return (
      <a key={o.id} className="waiting" href={`#cod/${o.id}`} style={light(stand.a)}>
        <span><Prize art={offer.art} cans={offer.cans} color={stand.a} /></span>
        <span><b>{offer.name}</b><small>{stand.where}</small></span>
        <time>{minutes(HOLD - (now - o.at))}</time>
      </a>
    );
  });
}

export function Stands({ fan }: { fan: Fan }) {
  const now = useSeconds(), have = balance(fan, now);
  const open = standsFor(fan, now);
  const [all, setAll] = useState(!open.length);
  const list = all ? [...stands].sort((x, y) => canGet(fan, y, now).length - canGet(fan, x, now).length) : open;
  const cheap = stands.flatMap((s) => s.offers).filter((o) => !taken(fan, o.id, now)).sort((x, y) => x.price - y.price)[0];
  return (
    <div className="stands">
      <h1 className="pad">Standuri</h1>
      <div className="stands-sum" role="img" aria-label={points(have)}><Led paint={bigNumber(String(have), 2)} live /></div>
      <p className="pad stands-line">
        {open.length
          ? `Ai puncte de dat la ${open.length === 1 ? "un stand" : `${open.length} standuri`}.`
          : cheap ? `Cel mai aproape: ${small(cheap.name)}, ${cheap.price} p.` : "Ai luat tot ce se putea lua."}{" "}
        <a href="#eu">Fă rost de puncte</a>
      </p>
      <Waiting fan={fan} />
      <div className="segments two" role="group" aria-label="Ce standuri vezi">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>Îți ajung punctele</button>
        <button type="button" aria-pressed={all} onClick={() => setAll(true)}>Toate</button>
      </div>
      {!list.length && <p className="pad dim stands-none">Deocamdată la niciunul. O partidă de Drop aduce până la 70 de puncte.</p>}
      {list.map((s) => (
        <article key={s.id} className="pad stand-row" style={light(s.a)}>
          <div className="line"><h2><a href={`#stand/${s.id}`}>{s.brand}</a></h2></div>
          <p>{s.about}. {s.where}.</p>
          <div className="tiles">{s.offers.map((o) => <Tile key={o.id} offer={o} stand={s} fan={fan} now={now} />)}</div>
        </article>
      ))}
      <BrandNote>Premiile, prețurile și stocul sunt fictive.</BrandNote>
    </div>
  );
}

export function StandScreen({ stand, fan, picked }: { stand: Stand; fan: Fan; picked?: string }) {
  const now = useSeconds(), have = balance(fan, now);
  const [id, setId] = useState(picked ?? (canGet(fan, stand, now).at(-1) ?? stand.offers[0]).id);
  const offer = stand.offers.find((o) => o.id === id) ?? stand.offers[0];
  const mine = taken(fan, offer.id, now), short = offer.price - have;
  return (
    <div className="stand" style={light(stand.a)}>
      <section className="stand-top">
        <Prize key={offer.id} art={offer.art} cans={offer.cans} color={stand.a} cols={44} scale={2} at={0.56} live />
        <div className="hero-top"><a href="#standuri" className="round" aria-label="Înapoi la standuri"><Icon name="back" /></a><a className="ghost" href="#eu">{have} p</a></div>
      </section>
      <div className="pad">
        <h1>{stand.brand}</h1>
        <p>{stand.about}. {stand.where}.</p>
        <div className="stand-list" role="group" aria-label="Alege premiul">
          {stand.offers.map((o) => {
            const got = taken(fan, o.id, now);
            return (
              <button key={o.id} type="button" aria-pressed={o === offer} onClick={() => setId(o.id)}>
                <span className="stand-art"><Prize art={o.art} cans={o.cans} color={stand.a} cols={17} /></span>
                <span><b>{o.name}</b><small>{o.note}</small></span>
                <span><b>{o.price} p</b><small>{got ? (got.done ? "Luat" : "Rezervat") : `${o.left} rămase`}</small></span>
              </button>
            );
          })}
        </div>
        {mine
          ? mine.done
            ? <button type="button" className="btn" disabled>L-ai luat deja</button>
            : <a className="btn" href={`#cod/${mine.id}`}>Vezi codul</a>
          : short > 0
            ? <a className="btn btn-quiet" href="#eu">Îți mai trebuie {short} p</a>
            : <button type="button" className="btn" onClick={() => { const code = reserve(offer.id); if (code) location.hash = `cod/${code}`; }}>{offer.name}, {offer.price} p. Rezervă</button>}
        <p className="dim stand-rule">{mine ? "Fiecare premiu se ia o singură dată pe seară." : `Îl ținem 20 de minute. Dacă nu ajungi, punctele se întorc la tine.`}</p>
      </div>
    </div>
  );
}

/** Codul arătat la stand. Ține tot ecranul, ca să se scaneze ușor. */
export function Voucher({ order, fan }: { order?: Order; fan: Fan }) {
  const now = useSeconds();
  if (!order) {
    return (
      <main className="fan voucher">
        <div className="pad voucher-end"><h1>Nu găsim codul</h1><p>Poate l-ai anulat sau e pe alt telefon.</p><a className="btn" href="#standuri">Vezi standurile</a></div>
      </main>
    );
  }
  const { offer, stand } = offerById(order.offer), state = orderState(order, now);
  if (state !== "activ") {
    return (
      <main className="fan voucher" style={light(stand.a)}>
        <div className="voucher-big" data-off={state !== "luat" || undefined}><Prize art={offer.art} cans={offer.cans} color={state === "luat" ? stand.a : "#57506b"} cols={40} scale={2} live={state === "luat"} /></div>
        <div className="pad voucher-end">
          <h1>{state === "luat" ? "E al tău" : "Codul a expirat"}</h1>
          <p>{state === "luat" ? `${offer.name}, ridicat de la ${stand.brand}. Ți-au rămas ${balance(fan, now)} p.` : `Cele ${order.price} p sunt din nou la tine.`}</p>
          <a className="btn" href={state === "luat" ? "#standuri" : `#stand/${stand.id}/${offer.id}`}>{state === "luat" ? "Vezi ce mai iei" : "Rezervă din nou"}</a>
          <a className="text-btn" href="#eu/premii">Premiile mele</a>
        </div>
      </main>
    );
  }
  return (
    <main className="fan voucher" style={light(stand.a)}>
      <header className="drop-bar"><a href="#eu/premii">Înapoi</a></header>
      <div className="pad voucher-what"><h1>{offer.name}</h1><p>Arată codul {offer.adult && "și buletinul "}la {stand.brand}, {small(stand.where)}.</p></div>
      <div className="voucher-qr"><QRCodeSVG value={order.id} level="M" marginSize={1} title={`Codul ${order.id}`} /><b>{order.id}</b></div>
      <div className="voucher-clock" role="timer" aria-label={`Mai ai ${Math.ceil((HOLD - (now - order.at)) / 60)} minute`}><Led paint={bigNumber(minutes(HOLD - (now - order.at)), 1)} cols={46} live /></div>
      <div className="pad voucher-do">
        <button type="button" className="btn" onClick={() => { pickUp(order.id); navigator.vibrate?.([30, 60, 90]); }}>Demo: standul scanează codul</button>
        <button type="button" className="text-btn" onClick={() => { location.hash = `stand/${stand.id}/${offer.id}`; cancel(order.id); }}>Renunț, vreau punctele înapoi</button>
      </div>
    </main>
  );
}

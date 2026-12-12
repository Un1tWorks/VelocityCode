"use client";

import { useEffect } from "react";
import { type Artist, artistById, artists, news, standById, stages } from "../api";
import { tr } from "../i18n";
import { Logo } from "../logo";
import type { BandPass } from "./band";
import { clock, type Fan, useFan, useHash, useNow, useSeconds } from "./fan-store";
import { Drop } from "./drop";
import { Game } from "./game";
import { Lights } from "./lights";
import { Me } from "./me";
import { bigNumber, dock, Led } from "./led";
import { BrandNote, inLight, Photo, type PixelName, Pixels } from "./visuals";
import { ArtistScreen, Program } from "./program";
import { balance, points } from "./points";
import { BrandBattle, Games } from "./ranking";
import { Selfie } from "./selfie";
import { Shelf, Sponsor, Stands, StandScreen, Voucher, Waiting } from "./stands";
import "./fest.css";

const tabs: { to: string; label: string; icon: PixelName; color: string }[] = [
  { to: "", get label() { return tr("Acasă", "Home"); }, icon: "home", color: "#8f78ff" },
  { to: "program", get label() { return tr("Program", "Line-up"); }, icon: "plan", color: "#2fc6e8" },
  { to: "jocuri", get label() { return tr("Joacă", "Play"); }, icon: "play", color: "#ff5a45" },
  { to: "standuri", get label() { return tr("Standuri", "Booths"); }, icon: "gift", color: "#ffb03a" },
  { to: "eu", get label() { return tr("Eu", "Me"); }, icon: "me", color: "#ff5cc0" },
];

/** Artistul care urmează pe scena mare: el dă culorile și jocul momentului. */
const nextOn = (minute: number): Artist =>
  artists.filter((x) => x.stage === "mare" && x.start > minute).sort((x, y) => x.start - y.start)[0] ?? artists[artists.length - 1];

export function Fest({ pass, onScan }: { pass: BandPass; onScan: () => void }) {
  const [view, id, more] = useHash().split("/");
  const now = useNow();
  const fan = useFan();
  const next = nextOn(Math.floor(now / 60));
  const artist = artistById(id), stand = standById(id);

  useEffect(() => { scrollTo(0, 0); }, [view, id]);

  // Jocul, luminile și codul de la stand iau tot ecranul.
  if (view === "joc" && artist) return <Game key={artist.id} artist={artist} pass={pass} />;
  if (view === "drop") return <Drop key={id} pass={pass} fan={fan} code={id} />;
  if (view === "lumini") return <Lights artist={next} team={pass.team} />;

  if (view === "cod") return <Voucher order={fan.orders.find((o) => o.id === id)} fan={fan} />;

  let body;
  if (view === "program") body = <Program now={now} fan={fan} />;
  else if (view === "artist" && artist) body = <ArtistScreen artist={artist} fan={fan} />;
  else if (view === "jocuri") body = <Games pass={pass} fan={fan} next={next} picked={artist} />;
  else if (view === "selfie") body = <Selfie artist={next} />;
  else if (view === "eu") body = <Me key={id} pass={pass} fan={fan} next={next} start={id} onScan={onScan} />;
  else if (view === "standuri") body = <Stands fan={fan} />;
  else if (view === "stand" && stand) body = <StandScreen key={`${id}/${more}`} stand={stand} fan={fan} picked={more} />;
  else body = <Home pass={pass} fan={fan} next={next} now={now} onScan={onScan} />;

  // Barei de jos îi spunem din ce secțiune face parte ecranul.
  const tab = view === "artist" ? "program" : view === "selfie" ? "" : view === "stand" ? "standuri" : view;
  const here = Math.max(0, tabs.findIndex((t) => t.to === tab));
  return (
    <div className="fan fest">
      <main key={view}>{body}</main>
      <nav className="tabs" aria-label={tr("Secțiuni", "Sections")}>
        <Led paint={dock(tabs.map((t) => t.color), here)} cols={65} />
        {tabs.map((t, i) => (
          <a key={t.to} href={`#${t.to}`} aria-current={i === here ? "page" : undefined} style={{ "--c": t.color } as React.CSSProperties}>
            <span><Pixels name={t.icon} /></span>{t.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

function Home({ pass, fan, next, now, onScan }: { pass: BandPass; fan: Fan; next: Artist; now: number; onScan: () => void }) {
  const minute = Math.floor(now / 60);
  const have = balance(fan, useSeconds());
  const left = Math.max(0, next.start * 60 - now);
  const playing = artists.filter((x) => x.start <= minute && x.end > minute);
  const done = fan.results[next.id];
  const tonight = [...artists].sort((x, y) => Number(playing.includes(y)) - Number(playing.includes(x)) || Number(x.end <= minute) - Number(y.end <= minute) || x.start - y.start);
  const [lead, ...rest] = news;
  return (
    <div className="home" style={inLight(next)}>
      <section className="hero">
        <a className="hero-photo" href={`#artist/${next.id}`} tabIndex={-1} aria-hidden="true"><Photo id={next.id} eager /></a>
        <div className="hero-top">
          <span className="fan-logo" role="img" aria-label="BOP-IT!"><Logo /></span>
          <div className="hero-do">
            <button type="button" className="ghost" onClick={onScan}>{tr("Scanează", "Scan")}</button>
            <a className="ghost" href="#eu">{pass.name}, {have} p</a>
          </div>
        </div>
        <div className="hero-text">
          <p>{tr("Urmează pe ", "Next on ")}{stages[next.stage]}</p>
          <h1><a href={`#artist/${next.id}`}>{next.name}</a></h1>
        </div>
      </section>
      <div className="clock" role="timer" aria-label={tr(`${Math.floor(left / 60)} minute până începe ${next.name}`, `${Math.floor(left / 60)} minutes until ${next.name} starts`)}><Led paint={bigNumber(`${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`, 2)} live /></div>
      <div className="pad start">
        <p>{tr("până începe, la ", "until it starts, at ")}{clock(next.start)}</p>
        <a className="btn" href={done ? `#jocuri/${next.id}` : `#joc/${next.id}`}>{done ? tr("Vezi clasamentul", "See the ranking") : tr("Joacă până începe", "Play until it starts")}</a>
      </div>

      <Sponsor artist={next} />

      <section>
        <div className="pad line"><h2>{tr("În seara asta", "Tonight")}</h2><a href="#program">{tr("Tot programul", "Full line-up")}</a></div>
        <div className="reel">
          {tonight.map((x) => {
            const live = playing.includes(x);
            return (
              <a key={x.id} href={`#artist/${x.id}`} style={inLight(x)} data-past={x.end <= minute || undefined}>
                <Photo id={x.id} sizes="12rem" />
                <span>
                  <b>{x.name}</b>
                  <small>{live ? tr(`Cântă acum, până la ${clock(x.end)}`, `On now, until ${clock(x.end)}`) : x.end <= minute ? tr("A cântat deja", "Already played") : `${clock(x.start)}, ${stages[x.stage]}`}</small>
                  {live && <i><i style={{ width: `${((now / 60 - x.start) / (x.end - x.start)) * 100}%` }} /></i>}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="pad">
        <h2>{tr("Bătălia brandurilor", "Battle of the brands")}</h2>
        <BrandBattle artist={next} pass={pass} fan={fan} />
      </section>

      <section>
        <div className="pad line"><h2>{tr("Ce iei cu ", "What you can get with ")}{points(have)}</h2><a href="#standuri">{tr("Toate", "All")}</a></div>
        <Waiting fan={fan} />
        <Shelf fan={fan} />
      </section>

      <section className="pad">
        <h2>{tr("Fă parte din show", "Be part of the show")}</h2>
        <div className="show">
          <a href="#lumini"><Photo id="public" /><span><b>{tr("Aprinde telefonul", "Light up your phone")}</b><small>{tr("În același ritm cu tot publicul", "In sync with the whole crowd")}</small></span></a>
          <a href="#selfie"><Photo id="telefon" /><span><b>{tr("Selfie de festival", "Festival selfie")}</b><small>{tr("Poza ta pe afișul ", "Your photo on the poster of ")}{next.name}</small></span></a>
        </div>
      </section>

      <section className="pad">
        <h2>{tr("Știri", "News")}</h2>
        <article className="lead">
          {lead.artist && <div><Photo id={lead.artist} /></div>}
          <time>{lead.time}</time><h3>{lead.title}</h3><p>{lead.text}</p>
        </article>
        <ul className="news">
          {rest.map((n) => (
            <li key={n.time}><div><time>{n.time}</time><h3>{n.title}</h3><p>{n.text}</p></div>{n.artist && <span><Photo id={n.artist} sizes="6rem" /></span>}</li>
          ))}
        </ul>
      </section>
      <BrandNote>{tr("Festivalul, artiștii, știrile și scorurile sunt fictive.", "The festival, artists, news and scores are made up.")}</BrandNote>
    </div>
  );
}

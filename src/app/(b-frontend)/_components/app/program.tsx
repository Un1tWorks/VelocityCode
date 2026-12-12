"use client";

import { useState } from "react";
import { type Artist, artists, encoreVotes, type StageId, stages } from "../api";
import { clock, type Fan, toggleSaved, updateFan } from "./fan-store";
import { evening, Led, loud, mixer } from "./led";
import { Sponsor } from "./stands";
import { BrandNote, Icon, inLight, Photo } from "./visuals";
import { tr } from "../i18n";

const FROM = 19 * 60 + 15, TO = 24 * 60;
const share = (minute: number) => (minute - FROM) / (TO - FROM);

const HEART = [".###...###.", "#####.#####", "###########", "###########", "###########", ".#########.", "..#######..", "...#####...", "....###....", ".....#....."];
const lit = (x: number, y: number) => HEART[y]?.[x] === "#";
const around = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cells = Array.from({ length: 13 * 12 }, (_, i) => ({ x: (i % 13) - 1, y: Math.floor(i / 13) - 1 }));
const heart = cells.filter(({ x, y }) => lit(x, y)).map(({ x, y }) => ({ x, y, edge: around.some(([dx, dy]) => !lit(x + dx, y + dy)), shine: (y === 2 && (x === 2 || x === 3)) || (x === 2 && y === 3) }));
const backing = cells.filter(({ x, y }) => lit(x, y) || around.some(([dx, dy]) => lit(x + dx, y + dy))).map(({ x, y }) => `M${x} ${y}h1v1h-1z`).join("");
const sparks = [[-7, -5], [0, -8], [7, -5], [9, 1], [-9, 1], [6, 6], [-6, 6]];

/** Inima de pe afiș, din aceiași pixeli ca peretele LED. La salvare se umple de jos în sus și scapă câteva scântei. */
function Save({ artist, fan }: { artist: Artist; fan: Fan }) {
  const on = fan.saved.includes(artist.id);
  const [hit, setHit] = useState(false);
  return (
    <button type="button" className="save" data-hit={(on && hit) || undefined} aria-pressed={on} aria-label={tr(`${on ? "Scoate" : "Pune"} ${artist.name} ${on ? "din" : "în"} programul tău`, `${on ? "Remove" : "Add"} ${artist.name} ${on ? "from" : "to"} your line-up`)} onClick={() => { setHit(true); toggleSaved(artist.id); }}>
      <svg viewBox="-1 -1 13 12" aria-hidden="true">
        {sparks.map(([x, y], i) => <rect key={i} className="spark" x="5.1" y="4.1" width="0.8" height="0.8" style={{ "--x": `${x}px`, "--y": `${y}px` } as React.CSSProperties} />)}
        <path d={backing} />
        {heart.map(({ x, y, edge, shine }) => <rect key={`${x} ${y}`} x={x + 0.08} y={y + 0.08} width="0.84" height="0.84" data-edge={edge || undefined} data-shine={shine || undefined} style={{ "--row": 9 - y } as React.CSSProperties} />)}
      </svg>
    </button>
  );
}

/** Concertele salvate care se calcă pe program. */
function clashes(saved: string[]) {
  const mine = artists.filter((x) => saved.includes(x.id)).sort((a, b) => a.start - b.start);
  return mine.flatMap((a, i) => mine.slice(i + 1).filter((b) => b.start < a.end).map((b) => ({ a, b, minutes: Math.min(a.end, b.end) - b.start })));
}

/** Ce se întâmplă pe o scenă la un minut dat: cine cântă sau cine urmează. */
function onStage(stage: StageId, minute: number) {
  const sets = artists.filter((x) => x.stage === stage).sort((p, q) => p.start - q.start);
  const live = sets.find((x) => x.start <= minute && minute < x.end);
  return { live, act: live ?? sets.find((x) => x.start > minute) ?? sets[sets.length - 1], over: minute >= sets[sets.length - 1].end };
}

type Filter = StageId | "toate" | "alese";
const filters = (): [Filter, string, string][] => [["toate", tr("Toate", "All"), "#8f78ff"], ["mare", tr("Mare", "Main"), "#ff5a45"], ["dig", tr("Dig", "Pier"), "#2fc6e8"], ["alese", tr("Alese", "Saved"), "#ff5cc0"]];
const concerts = (n: number) => (n === 0 ? tr("niciunul", "none") : n === 1 ? tr("un concert", "one concert") : tr(`${n} concerte`, `${n} concerts`));
const stageNote = (stage: StageId, minute: number) => {
  const { live, act, over } = onStage(stage, minute);
  return live ? tr("cântă acum", "on now") : over ? tr("s-a terminat", "finished") : tr(`la ${clock(act.start)}`, `at ${clock(act.start)}`);
};
const inMinutes = (n: number) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h ${n % 60 ? `${n % 60} min` : ""}`.trim());

export function Program({ now, fan }: { now: number; fan: Fan }) {
  const [filter, setFilter] = useState<Filter>("toate");
  const conflicts = clashes(fan.saved);
  const minute = Math.floor(now / 60);
  const list = artists.filter((x) => (filter === "toate" ? true : filter === "alese" ? fan.saved.includes(x.id) : x.stage === filter)).sort((p, q) => p.start - q.start);
  const next = artists.filter((x) => x.start > minute).sort((p, q) => p.start - q.start)[0];
  return (
    <div className="plan">
      <Evening minute={minute} fan={fan} />
      <div className="desk" role="group" aria-label={tr("Ce concerte vezi", "Which concerts you see")}>
        <Led paint={mixer(filters().map((f) => f[2]), filters().findIndex((f) => f[0] === filter))} cols={60} live />
        {filters().map(([id, label, color]) => (
          <button key={id} type="button" aria-pressed={filter === id} style={{ "--c": color } as React.CSSProperties} onClick={() => setFilter(id)}>
            <b>{label}</b><small>{id === "toate" ? concerts(artists.length) : id === "alese" ? concerts(fan.saved.length) : stageNote(id, minute)}</small>
          </button>
        ))}
      </div>
      <div className="plan-note" role="status">
        {conflicts.length > 0 && (
          <div>
            <p>{conflicts.length === 1 ? tr("Două concerte alese se suprapun", "Two of your concerts overlap") : tr("Unele concerte alese se suprapun", "Some of your concerts overlap")}</p>
            <ul>{conflicts.map(({ a, b, minutes }) => <li key={a.id + b.id}><b>{a.name}</b>{tr(" cu ", " by ")}<b>{b.name}</b><span>{minutes} min</span></li>)}</ul>
          </div>
        )}
      </div>
      <ul className="bill">
        {list.map((x) => {
          const live = x.start <= minute && x.end > minute, past = x.end <= minute;
          return (
            <li key={x.id} style={inLight(x)} data-stage={x.stage} data-size={past ? "past" : live ? "live" : x === next || x.end - x.start > 60 ? "big" : undefined}>
              <a href={`#artist/${x.id}`}>
                <Photo id={x.id} sizes="28rem" />
                <time>{clock(x.start)}</time>
                <span>
                  <b>{x.name}</b>
                  <small>{past ? tr("A cântat deja", "Already played") : live ? tr(`Cântă acum, încă ${inMinutes(x.end - minute)}`, `On now, ${inMinutes(x.end - minute)} left`) : `${x.genre}, ${x === next ? tr(`începe în ${inMinutes(x.start - minute)}`, `starts in ${inMinutes(x.start - minute)}`) : tr(`până la ${clock(x.end)}`, `until ${clock(x.end)}`)}`}</small>
                  <small>{tr("Cu ", "With ")}{x.coupon.brand}</small>
                </span>
                {live && <i><Led paint={loud(x.a)} cols={58} live /></i>}
              </a>
              {!past && <Save artist={x} fan={fan} />}
              <span className="bill-where">{stages[x.stage]}</span>
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="pad dim">{tr("Încă nu ai ales niciun concert. Apasă pe inimă la cele pe care nu vrei să le pierzi.", "You haven't picked any concerts yet. Tap the heart on the ones you don't want to miss.")}</p>}
    </div>
  );
}

/** Toată seara pe un perete LED. Tragi cu degetul și vezi cine cântă la ora aceea pe fiecare scenă. */
function Evening({ minute, fan }: { minute: number; fan: Fan }) {
  const [picked, setPicked] = useState<number | null>(null);
  const at = picked ?? minute;
  const sides = { mare: onStage("mare", at), dig: onStage("dig", at) };
  const cut = !!sides.mare.live === !!sides.dig.live ? 50 : sides.mare.live ? 66 : 34;
  const sets = artists.map((x) => ({ from: share(x.start), to: share(x.end), lane: x.stage === "mare" ? 0 : 1, color: x.a, mine: fan.saved.includes(x.id) }));
  return (
    <section className="eve">
      <div className="eve-photos" style={{ "--cut": `${cut}%` } as React.CSSProperties}>
        {(["mare", "dig"] as const).map((stage) => {
          const { live, act, over } = sides[stage];
          return (
            <a key={stage} href={`#artist/${act.id}`} data-stage={stage} data-live={!!live || undefined} style={inLight(act)}>
              <Photo key={act.id} id={act.id} eager />
              <span><small>{stages[stage]}</small><b>{act.name}</b><small>{live ? tr(`până la ${clock(act.end)}`, `until ${clock(act.end)}`) : over ? tr("s-a terminat", "finished") : tr(`de la ${clock(act.start)}`, `from ${clock(act.start)}`)}</small></span>
            </a>
          );
        })}
      </div>
      <div className="eve-top"><h1>{tr("Program", "Line-up")}</h1><p aria-hidden="true">{picked === null ? tr("acum", "now") : tr("la ora", "at")}<b>{clock(at)}</b></p></div>
      <div className="eve-wall">
        <Led paint={evening(sets, share(at), share(minute))} cols={64} live />
        <input type="range" min={FROM} max={TO} step={5} value={at} aria-label={tr("Alege ora", "Pick a time")} aria-valuetext={clock(at)} onChange={(e) => setPicked(Number(e.target.value))} />
      </div>
      <div className="eve-hours" aria-hidden="true">{[20, 21, 22, 23].map((h) => <span key={h} style={{ left: `${share(h * 60) * 100}%` }}>{h}:00</span>)}</div>
      <div className="pad eve-hint">
        <p>{picked === null ? tr("Trage pe perete și vezi cine cântă mai târziu.", "Drag along the wall to see who plays later.") : at < minute ? tr("Asta a fost deja.", "That already happened.") : at === minute ? tr("Asta e acum.", "That's now.") : tr(`Peste ${inMinutes(at - minute)}.`, `In ${inMinutes(at - minute)}.`)}</p>
        {picked !== null && <button type="button" className="text-btn" onClick={() => setPicked(null)}>{tr("Înapoi la acum", "Back to now")}</button>}
      </div>
    </section>
  );
}

export function ArtistScreen({ artist, fan }: { artist: Artist; fan: Fan }) {
  const vote = fan.votes[artist.id];
  const result = fan.results[artist.id];
  return (
    <div className="artist" style={inLight(artist)}>
      <section className="hero">
        <div className="hero-photo"><Photo id={artist.id} eager /></div>
        <div className="hero-top"><a href="#program" className="round" aria-label={tr("Înapoi la program", "Back to the line-up")}><Icon name="back" /></a><Save artist={artist} fan={fan} /></div>
        <div className="hero-text"><p>{artist.genre}</p><h1>{artist.name}</h1></div>
      </section>
      <div className="pad start">
        <p>{clock(artist.start)}–{clock(artist.end)}, {stages[artist.stage]}</p>
        <a className="btn" href={result ? `#jocuri/${artist.id}` : `#joc/${artist.id}`}>{result ? tr("Vezi clasamentul", "See the ranking") : tr("Joacă un minut", "Play for a minute")}</a>
      </div>

      <Sponsor artist={artist} />

      <section className="pad">
        <h2>{tr("Citește înainte să joci", "Read before you play")}</h2>
        <ul className="know">{artist.facts.map((f) => <li key={f}>{f}</li>)}</ul>
      </section>

      <section className="pad">
        <h2>{tr("Ce piesă vrei la bis?", "Which song do you want for the encore?")}</h2>
        <ul className="encore">
          {encoreVotes(artist, vote).map(({ song, percent }) => (
            <li key={song}>
              <button type="button" aria-pressed={vote === song} style={{ "--p": vote ? `${percent}%` : "0%" } as React.CSSProperties} onClick={() => updateFan((f) => ({ votes: { ...f.votes, [artist.id]: song } }))}>
                <span>{song}</span>{vote && <b>{percent}%</b>}
              </button>
            </li>
          ))}
        </ul>
        <p className="dim">{vote ? tr("Îți poți schimba votul până începe bisul.", "You can change your vote until the encore starts.") : tr("Vezi cum a votat publicul după ce alegi.", "Pick one to see how the crowd voted.")}</p>
      </section>
      <BrandNote>{tr("Artistul, melodiile și voturile sunt fictive.", "The artist, songs and votes are made up.")}</BrandNote>
    </div>
  );
}

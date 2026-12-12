"use client";

import { useMemo, useRef } from "react";
import type { Team } from "@/lib/types";
import { type Artist, artists, battleOf, type GameResult, type Player, ranking } from "../api";
import type { BandPass } from "./band";
import { type Fan, updateFan } from "./fan-store";
import { Abyss, type Dive } from "./abyss";
import { Depths, metres } from "./drop";
import { Led } from "./led";
import { versus } from "./sprites";
import { BrandNote, Can, inLight, Photo } from "./visuals";

export const playerOf = (pass: BandPass, r: GameResult): Player => ({ name: pass.playerLabel, score: r.score, seconds: r.seconds, team: pass.team, me: true });

/** Sponsorul concertului și rivalul lui. Contează media pe jucător, ca brandul cu mai mulți susținători să nu câștige din start. */
export function BrandBattle({ artist, pass, fan }: { artist: Artist; pass: BandPass; fan: Fan }) {
  const battle = battleOf(artist.coupon.brand), mine = fan.sides[battle.brand];
  const games = artists.filter((x) => x.coupon.brand === battle.brand);
  const played = games.filter((x) => fan.results[x.id]);
  const list = games.flatMap((x) => {
    const r = fan.results[x.id];
    return ranking(x.id, r && mine && { ...playerOf(pass, r), team: mine });
  });
  const mean = (t: Team) => {
    const side = list.filter((p) => p.team === t);
    return side.reduce((s, p) => s + p.score, 0) / (side.length || 1);
  };
  const left = mean("left"), right = mean("right"), all = left + right || 1;
  // Diferențele de medie sunt mici, deci pe perete se văd de două ori mai mari.
  const split = Math.max(0.36, Math.min(0.64, 0.5 + (left / all - 0.5) * 2));
  const brought = played.reduce((s, x) => s + fan.results[x.id].score, 0);
  const wall = useMemo(() => versus(battle.left, battle.right, split, mine), [battle, split, mine]);
  return (
    <div className="battle">
      <p className="battle-ask">{battle.left.name} sau {battle.right.name}?</p>
      <div className="battle-wall" data-photo={!!battle.left.can || undefined}>
        <Led paint={wall} cols={64} live />
        {(["left", "right"] as const).map((t) => battle[t].can && <span key={t} data-side={t} data-mine={mine === t || undefined}><Can id={battle[t].can} /></span>)}
      </div>
      <div className="battle-sides" role="group" aria-label="Alege brandul pentru care joci">
        {(["left", "right"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={mine === t} style={{ "--c": battle[t].color } as React.CSSProperties}
            onClick={() => { updateFan((f) => ({ sides: { ...f.sides, [battle.brand]: t } })); navigator.vibrate?.(20); }}>
            <b>{(t === "left" ? left : right).toFixed(1).replace(".", ",")}</b>
            <span>{battle[t].name}</span>
            <small>{mine === t ? "Alegerea ta" : mine ? "Treci aici" : "Alege"}</small>
          </button>
        ))}
      </div>
      <p>
        {!mine ? "Alege un brand. Punctele din jocul tău îl împing mai departe."
          : played.length ? `Ai adus ${brought} p. Câștigă brandul cu media mai mare pe jucător.`
          : <>Încă nu l-ai ajutat. <a href={`#joc/${artist.id}`}>Joacă {artist.name}</a></>}
      </p>
    </div>
  );
}

export function Board({ artistId, me }: { artistId: string; me?: Player }) {
  const list = ranking(artistId, me).map((p, i) => ({ ...p, place: i + 1 }));
  const mine = list.find((p) => p.me);
  const shown = list.slice(0, 8);
  if (mine && mine.place > 8) shown.push(mine);
  return (
    <ol className="board">
      {shown.map((p) => (
        <li key={`${p.place}-${p.name}`} data-me={p.me || undefined} data-gap={p.place > 9 || undefined}>
          <b>{p.place}</b><span>{p.name}{p.me && ", tu"}</span><span>{p.score} p</span><span>{p.seconds} s</span>
        </li>
      ))}
    </ol>
  );
}

export function Games({ pass, fan, next, picked }: { pass: BandPass; fan: Fan; next: Artist; picked?: Artist }) {
  const artist = picked ?? next;
  const result = fan.results[artist.id];
  const me = result && playerOf(pass, result);
  const dive = useRef<Dive>({ to: 0, ball: "disco", floor: true });
  return (
    <div className="arena">
      <h1 className="pad">Joacă</h1>
      <a className="arena-drop" href="#drop">
        <Abyss dive={dive} at={0.46} />
        <span>
          <b>Drop</b>
          <small>{fan.drop.best > 0 && `Recordul tău: ${metres(fan.drop.best)}. `}Spune ce nu spune nimeni și globul cade mai adânc. Singur sau 1 la 1.</small>
          <i>Joacă Drop</i>
        </span>
      </a>
      <section className="pad"><h2>Bătălia brandurilor</h2><BrandBattle artist={artist} pass={pass} fan={fan} /></section>
      <section className="pad"><h2>Cele mai adânci căderi</h2><Depths name={pass.playerLabel} best={fan.drop.best} /></section>
      <section className="pad"><h2>Un minut cu un artist</h2></section>
      <div className="picker" role="group" aria-label="Alege artistul">
        {[next, ...artists.filter((x) => x !== next)].map((x) => (
          <a key={x.id} href={`#jocuri/${x.id}`} style={inLight(x)} aria-current={x === artist || undefined}>
            <Photo id={x.id} sizes="10rem" /><b>{x.name}</b>
          </a>
        ))}
      </div>
      <section className="pad arena-go">
        <p>
          {result
            ? `Ai răspuns corect la ${result.correct} din ${result.total}, în ${result.seconds} secunde.`
            : `Un minut de comenzi rapide, doar despre ${artist.name}. Premiul: ${artist.coupon.title[0].toLowerCase()}${artist.coupon.title.slice(1)}, la ${artist.coupon.brand}.`}
        </p>
        <a className="btn" href={`#joc/${artist.id}`}>{result ? "Joacă din nou, pentru demo" : `Joacă ${artist.name}`}</a>
      </section>
      <section className="pad">
        <h2>Clasament {artist.name}</h2>
        <Board artistId={artist.id} me={me} />
        <p className="dim">Contează răspunsurile corecte, apoi timpul.</p>
      </section>
      <BrandNote>Ceilalți jucători sunt inventați.</BrandNote>
    </div>
  );
}

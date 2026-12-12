"use client";

import { useEffect, useRef, useState } from "react";
import { type Artist, artists } from "../api";
import { markDone } from "./fan-store";
import { duo, Led, renderLed } from "./led";
import { Icon, inLight, Photo } from "./visuals";
import { tr } from "../i18n";

const W = 1080, H = 1350, WALL = 216;

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = no;
  img.src = src;
});

/** Poza, numele artistului și peretele LED de pe site, într-o singură imagine făcută pe telefon. */
async function compose(file: File, artist: Artist): Promise<Blob> {
  const photoUrl = URL.createObjectURL(file);
  try {
    const [photo] = await Promise.all([load(photoUrl), document.fonts.load("700 100px Unbounded")]);
    const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
    const g = canvas.getContext("2d")!;
    const k = Math.max(W / photo.width, (H - WALL) / photo.height);
    g.fillStyle = "#0b0912";
    g.fillRect(0, 0, W, H);
    g.drawImage(photo, (W - photo.width * k) / 2, (H - WALL - photo.height * k) / 2, photo.width * k, photo.height * k);
    const shade = g.createLinearGradient(0, H - WALL - 520, 0, H - WALL);
    shade.addColorStop(0, "rgb(11 9 18 / 0)");
    shade.addColorStop(1, "#0b0912");
    g.fillStyle = shade;
    g.fillRect(0, H - WALL - 520, W, 520);
    g.fillStyle = "#0b0912";
    g.fillRect(0, H - WALL, W, WALL);
    g.save();
    g.translate(0, H - WALL);
    renderLed(g, W, WALL, 72, duo(artist.a, artist.b), 6);
    g.restore();
    g.fillStyle = "#fff";
    let size = 140;
    do g.font = `700 ${(size -= 4)}px Unbounded`; while (g.measureText(artist.name).width > W - 120);
    g.fillText(artist.name, 56, H - WALL - 84);
    g.font = "600 36px Onest, sans-serif";
    g.fillText("SunWave Beach Fest", 60, H - WALL - 26);
    return await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), "image/jpeg", 0.9));
  } finally {
    URL.revokeObjectURL(photoUrl);
  }
}

export function Selfie({ artist: first }: { artist: Artist }) {
  const [artist, setArtist] = useState(first);
  const [photo, setPhoto] = useState<File | null>(null);
  const [shot, setShot] = useState<{ url: string; file: File } | null>(null);
  const [note, setNote] = useState("");
  const turn = useRef(0);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  async function make(picked: File, who: Artist) {
    const mine = ++turn.current;
    setNote(tr("Pregătesc afișul…", "Making the poster…"));
    try {
      const blob = await compose(picked, who);
      if (mine !== turn.current) return; // între timp ai ales alt artist
      setShot({ url: URL.createObjectURL(blob), file: new File([blob], "selfie-festival.jpg", { type: "image/jpeg" }) });
      setNote("");
      markDone("selfie");
    } catch {
      if (mine === turn.current) setNote(tr("Nu am putut deschide poza. Încearcă una nouă.", "Couldn't open the photo. Try a new one."));
    }
  }

  function take(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    setPhoto(picked);
    void make(picked, artist);
  }

  function pick(who: Artist) {
    setArtist(who);
    if (photo) void make(photo, who);
  }

  async function share() {
    if (!shot) return;
    if (navigator.canShare?.({ files: [shot.file] })) {
      await navigator.share({ files: [shot.file] }).catch((e: Error) => { if (e.name !== "AbortError") setNote(tr("Nu am putut trimite poza.", "Couldn't send the photo.")); });
    } else Object.assign(document.createElement("a"), { href: shot.url, download: shot.file.name }).click();
  }

  return (
    <div className="selfie" style={inLight(artist)}>
      <h1 className="sr-only">{tr("Selfie de festival", "Festival selfie")}</h1>
      <div className="selfie-frame">
        <a href="#" className="round" aria-label={tr("Înapoi acasă", "Back home")}><Icon name="back" /></a>
        <div className="selfie-live" hidden={!!shot}>
          <div className="selfie-shot"><Photo id="telefon" eager /></div>
          <div className="selfie-wall"><Led paint={duo(artist.a, artist.b)} cols={72} live /></div>
          <div className="selfie-aim" />
          <div><b>{artist.name}</b><small>SunWave Beach Fest</small></div>
        </div>
        {/* Imaginea e făcută pe telefon, nu are ce optimiza next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot.url} alt={tr(`Selfie-ul tău pe afișul ${artist.name}`, `Your selfie on the ${artist.name} poster`)} />}
      </div>
      <div className="selfie-who" role="group" aria-label={tr("Pe afișul cui apari", "Whose poster you're on")}>
        {artists.map((x) => <button key={x.id} type="button" style={inLight(x)} aria-pressed={x.id === artist.id} aria-label={x.name} onClick={() => pick(x)}><Photo id={x.id} sizes="4rem" /></button>)}
      </div>
      <div className="selfie-do">
        <label><Icon name="gallery" />{tr("Galerie", "Gallery")}<input type="file" accept="image/*" onChange={take} /></label>
        <label><svg className="shutter" viewBox="-40 -40 80 80" aria-hidden="true"><circle r="36" /><circle r="30" /></svg>{shot ? tr("Altă poză", "Another photo") : tr("Fă o poză", "Take a photo")}<input type="file" accept="image/*" capture="user" onChange={take} /></label>
        <button type="button" disabled={!shot} onClick={share}><Icon name="send" />{tr("Trimite", "Send")}</button>
      </div>
      <p className="selfie-note" role="status">{note || tr("Alege artistul de pe afiș. Poza rămâne pe telefonul tău.", "Choose the artist on the poster. The photo stays on your phone.")}</p>
    </div>
  );
}

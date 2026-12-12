"use client";

import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { isDemo } from "../api";
import { empty, update } from "./store";
import { tr } from "../i18n";

export function LiveStep({ id, name, joinUrl }: { id: string; name: string; joinUrl: string }) {
  const qr = useRef<SVGSVGElement>(null);
  const [copied, setCopied] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(tr("Link copiat.", "Link copied."));
    } catch {
      setCopied(tr("Nu am putut copia. Selectează linkul de mai sus.", "Couldn't copy. Select the link above."));
    }
  }

  function download() {
    if (!qr.current) return;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(qr.current)], { type: "image/svg+xml" }));
    Object.assign(document.createElement("a"), { href: url, download: "cod-campanie.svg" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="live">
      <div className="live-copy">
        <h1>{name}</h1>
        <p>{tr("Campania e pornită. Deschide ecranul de scenă pe laptopul legat la ecranul mare.", "The campaign is live. Open the stage screen on the laptop connected to the big screen.")}</p>
        <p className="live-url">{joinUrl.replace(/^https?:\/\//, "")}</p>
        <div className="live-actions">
          <a className="org-btn" href={`/stage/${id}`} target="_blank">{tr("Ecranul de scenă", "Stage screen")}</a>
          <a className="org-btn" href={`/analytics/${id}`} target="_blank">{tr("Cifre pentru sponsor", "Numbers for the sponsor")}</a>
          <button type="button" className="org-btn org-btn-quiet" onClick={copy}>{tr("Copiază linkul", "Copy the link")}</button>
          <button type="button" className="org-btn org-btn-quiet" onClick={download}>{tr("Descarcă codul", "Download the code")}</button>
        </div>
        <p role="status" className="live-status">{copied}</p>
        {isDemo(id) && <p className="live-demo">{tr("Campanie de probă, salvată doar în acest browser. De pe alt telefon nu se deschide. ", "Practice campaign, saved in this browser only. It won't open on another phone. ")}<a href={joinUrl} target="_blank">{tr("Joac-o aici", "Play it here")}</a></p>}
        <button type="button" className="org-link" onClick={() => update(empty)}>{tr("Fă altă campanie", "Make another campaign")}</button>
      </div>
      <div className="live-qr"><QRCodeSVG ref={qr} value={joinUrl} level="M" marginSize={4} bgColor="#ffffff" fgColor="#1c0710" title={tr(`Cod QR pentru ${name}`, `QR code for ${name}`)} /></div>
    </div>
  );
}

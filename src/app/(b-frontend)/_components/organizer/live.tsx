"use client";

import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import { isDemo } from "../api";
import { empty, update } from "./store";

export function LiveStep({ id, name, joinUrl }: { id: string; name: string; joinUrl: string }) {
  const qr = useRef<SVGSVGElement>(null);
  const [copied, setCopied] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied("Link copiat.");
    } catch {
      setCopied("Nu am putut copia. Selectează linkul de mai sus.");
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
        <p>Campania e pornită. Deschide ecranul de scenă pe laptopul legat la ecranul mare.</p>
        <p className="live-url">{joinUrl.replace(/^https?:\/\//, "")}</p>
        <div className="live-actions">
          <a className="org-btn" href={`/stage/${id}`} target="_blank">Ecranul de scenă</a>
          <a className="org-btn" href={`/analytics/${id}`} target="_blank">Cifre pentru sponsor</a>
          <button type="button" className="org-btn org-btn-quiet" onClick={copy}>Copiază linkul</button>
          <button type="button" className="org-btn org-btn-quiet" onClick={download}>Descarcă codul</button>
        </div>
        <p role="status" className="live-status">{copied}</p>
        {isDemo(id) && <p className="live-demo">Campanie de probă, salvată doar în acest browser. De pe alt telefon nu se deschide. <a href={joinUrl} target="_blank">Joac-o aici</a></p>}
        <button type="button" className="org-link" onClick={() => update(empty)}>Fă altă campanie</button>
      </div>
      <div className="live-qr"><QRCodeSVG ref={qr} value={joinUrl} level="M" marginSize={4} bgColor="#ffffff" fgColor="#1c0710" title={`Cod QR pentru ${name}`} /></div>
    </div>
  );
}

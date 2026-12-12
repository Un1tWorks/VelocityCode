"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "../logo";
import { type BandPass, DEMO_CODE, festivals, parseScan, randomDemoCode, readBand } from "./band";
import { saveBand, useBand } from "./band-store";
import { InstallButton, InstallSheet } from "./install";
import { Scanner } from "./scanner";
import { Fest } from "./fest";
import { Wristband } from "./wristband";
import "../brand.css";
import "./fan-app.css";

export function FanApp() {
  const band = useBand();
  const [scanAgain, setScanAgain] = useState(false);
  const [pass, setPass] = useState<BandPass | null>(null);

  // Brățara scanată cu camera telefonului deschide direct /app?b=COD.
  useEffect(() => {
    const found = parseScan(new URLSearchParams(location.search).get("b") ?? "");
    if (found && "band" in found) saveBand(found.band);
    if (found) history.replaceState(history.state, "", location.pathname + location.hash);
  }, []);

  useEffect(() => {
    if (!band) return;
    let current = true;
    readBand(band).then((p) => current && setPass(p));
    return () => { current = false; };
  }, [band]);

  if (band === undefined) return <main className="fan" />;
  if (!band || scanAgain) {
    return <ScanScreen onDone={() => setScanAgain(false)} onBack={band ? () => setScanAgain(false) : undefined} />;
  }
  if (!pass) return <main className="fan" />;
  return <Fest pass={pass} onScan={() => setScanAgain(true)} />;
}

function TopBar({ onBack }: { onBack?: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <header className="fan-top">
      <span className="fan-logo" role="img" aria-label="BOP-IT!"><Logo /></span>
      {onBack
        ? <button type="button" className="text-btn" onClick={onBack}>Înapoi</button>
        : <InstallButton className="text-btn" sheet={sheet} />}
      <InstallSheet ref={sheet} />
    </header>
  );
}

function ScanScreen({ onDone, onBack }: { onDone: () => void; onBack?: () => void }) {
  const router = useRouter();
  const [camera, setCamera] = useState(false);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");

  const accept = (text: string) => {
    const found = parseScan(text);
    if (!found) return setError("Codul e prea scurt. Verifică-l pe brățară.");
    setCamera(false);
    if ("game" in found) return router.push(found.game);
    saveBand(found.band);
    onDone();
  };

  return (
    <main className="fan scan">
      <TopBar onBack={onBack} />

      <div className="scan-stage" data-camera={camera}>
        {camera ? (
          <>
            <Scanner onRead={accept} onError={(m) => { setCamera(false); setError(m); }} />
            <span className="finder" aria-hidden="true" />
          </>
        ) : (
          <div className="scan-band" aria-hidden="true">
            <Wristband code={DEMO_CODE} label={festivals[0].name} color={festivals[0].color} ink={festivals[0].ink} />
          </div>
        )}
      </div>

      <div className="scan-copy">
        <h1>Scanează brățara</h1>
        <p>{camera ? "Ține codul QR în cadru." : "Codul QR de pe brățară îți deschide profilul de la festival."}</p>
        <p className="scan-error" role="alert">{error}</p>

        {typing ? (
          <form className="code-form" onSubmit={(e) => { e.preventDefault(); accept(String(new FormData(e.currentTarget).get("code"))); }}>
            <label htmlFor="code">Codul de pe brățară</label>
            <div>
              <input id="code" name="code" placeholder={DEMO_CODE} autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus required />
              <button type="submit" className="btn">Continuă</button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn" onClick={() => { setError(""); setCamera(!camera); }}>
            {camera ? "Oprește camera" : "Pornește camera"}
          </button>
        )}

        <div className="scan-alt">
          <button type="button" className="text-btn" onClick={() => { setError(""); setCamera(false); setTyping(!typing); }}>
            {typing ? "Folosește camera" : "Scrie codul"}
          </button>
          <button type="button" className="text-btn" onClick={() => accept(randomDemoCode())}>Încearcă o brățară demo</button>
        </div>
      </div>
    </main>
  );
}

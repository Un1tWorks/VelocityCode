"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { tr } from "../i18n";
import { LangSwitch } from "../lang-root";
import { Logo } from "../logo";
import { type BandPass, DEMO_CODE, festivals, parseScan, readBand } from "./band";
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
  const done = useCallback(() => setScanAgain(false), []);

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
    return <ScanScreen onDone={done} onBack={band ? () => setScanAgain(false) : undefined} />;
  }
  if (!pass) return <main className="fan" />;
  return <Fest pass={pass} onScan={() => setScanAgain(true)} />;
}

function TopBar({ onBack }: { onBack?: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <header className="fan-top">
      <span className="fan-logo" role="img" aria-label="BOP-IT!"><Logo /></span>
      <LangSwitch />
      {onBack
        ? <button type="button" className="text-btn" onClick={onBack}>{tr("Înapoi", "Back")}</button>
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
  const [demo, setDemo] = useState<BandPass | null>(null);
  const [read, setRead] = useState(false); // brățara demo a fost „citită”, intrăm imediat

  // Persoana fictivă de pe brățara demo.
  useEffect(() => {
    let current = true;
    readBand(DEMO_CODE).then((p) => current && setDemo(p));
    return () => { current = false; };
  }, []);
  useEffect(() => {
    if (!read) return;
    const t = setTimeout(() => { saveBand(DEMO_CODE); onDone(); }, 900);
    return () => clearTimeout(t);
  }, [read, onDone]);

  const accept = (text: string) => {
    const found = parseScan(text);
    if (!found) return setError(tr("Ăsta nu e un cod BOP-IT! Scanează brățara sau codul jocului.", "That isn't a BOP-IT! code. Scan your wristband or the game code."));
    setCamera(false);
    if ("game" in found) return router.push(found.game);
    saveBand(found.band);
    onDone();
  };

  return (
    <main className="fan scan">
      <TopBar onBack={onBack} />

      <div className="scan-stage" data-camera={camera} data-read={read || undefined}>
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
        {!camera && <span className="finder" aria-hidden="true"><i /></span>}
      </div>

      <div className="scan-copy">
        <h1>{tr("Scanează brățara", "Scan your wristband")}</h1>
        <p role="status">
          {read ? tr("Brățară citită. Intri în aplicație.", "Wristband read. Opening the app.")
            : camera ? tr("Ține codul QR în cadru.", "Keep the QR code inside the frame.")
            : tr("Ține codul QR în fața camerei și intri în profilul tău. Merge și codul unui joc de pe ecran.", "Hold the QR code up to the camera to open your profile. Game codes from the big screen work too.")}
        </p>
        <p className="scan-error" role="alert">{error}</p>

        {typing ? (
          <form className="code-form" onSubmit={(e) => { e.preventDefault(); accept(String(new FormData(e.currentTarget).get("code"))); }}>
            <label htmlFor="code">{tr("Codul de pe brățară", "Wristband code")}</label>
            <div>
              <input id="code" name="code" placeholder={DEMO_CODE} autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus required />
              <button type="submit" className="btn">{tr("Continuă", "Continue")}</button>
            </div>
          </form>
        ) : (
          <>
            <button type="button" className="btn" disabled={read || !demo} onClick={() => { setError(""); setCamera(false); setRead(true); }}>
              {tr("Intră în aplicație ca", "Open the app as")} {demo?.name ?? "…"}
            </button>
            <p className="scan-who">{tr("Demo: persoana și brățara sunt fictive.", "Demo: this person and wristband are made up.")}</p>
          </>
        )}

        <div className="scan-alt">
          <button type="button" className="text-btn" disabled={read} onClick={() => { setError(""); setTyping(false); setCamera(!camera); }}>
            {camera ? tr("Oprește camera", "Turn camera off") : tr("Scanează cu camera", "Scan with the camera")}
          </button>
          <button type="button" className="text-btn" disabled={read} onClick={() => { setError(""); setCamera(false); setTyping(!typing); }}>
            {typing ? tr("Intră cu brățara demo", "Use the demo wristband") : tr("Scrie codul", "Type the code")}
          </button>
        </div>
      </div>
    </main>
  );
}

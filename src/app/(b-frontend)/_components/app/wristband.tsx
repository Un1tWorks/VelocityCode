"use client";

import { QRCodeSVG } from "qrcode.react";
import { useSyncExternalStore } from "react";
import { tr } from "../i18n";
import "./wristband.css";

const noop = () => () => {};

/** Brățara de festival. Codul QR este real: se poate scana de pe ecran. */
export function Wristband({ code, label, color, ink }: { code: string; label: string; color: string; ink: string }) {
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  return (
    <div className="band" style={{ "--band": color, "--band-ink": ink } as React.CSSProperties}>
      <span className="band-name" aria-hidden="true">{label}</span>
      <span className="band-tag">
        {origin && (
          <QRCodeSVG value={`${origin}/app?b=${encodeURIComponent(code)}`} level="M" marginSize={0} bgColor="#ffffff" fgColor="#150b2e" title={tr(`Codul brățării ${code}`, `Wristband code ${code}`)} />
        )}
      </span>
      <span className="band-code">{code}</span>
    </div>
  );
}

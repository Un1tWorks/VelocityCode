"use client";

import { useEffect, useEffectEvent, useId } from "react";
import { tr } from "../i18n";

function explain(reason: unknown) {
  const text = String(reason);
  if (/NotAllowed|Permission/i.test(text)) return tr("Camera e blocată. Dă-i voie din setările browserului sau scrie codul.", "The camera is blocked. Allow it in your browser settings or type the code.");
  if (/NotFound|DevicesNotFound/i.test(text)) return tr("Nu am găsit nicio cameră. Scrie codul.", "No camera found. Type the code.");
  return tr("Camera nu a pornit. Încearcă din nou sau scrie codul.", "The camera didn't start. Try again or type the code.");
}

export function Scanner({ onRead, onError }: { onRead: (text: string) => void; onError: (message: string) => void }) {
  const id = useId(); // fiecare pornire are elementul ei, ca oprirea camerei vechi să nu o golească pe cea nouă
  const read = useEffectEvent(onRead);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    let closed = false;
    let stop = () => {};

    (async () => {
      if (!navigator.mediaDevices) throw new Error("Camera cere https");
      // Biblioteca se încarcă abia la deschiderea camerei, ca aplicația să pornească repede.
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      if (closed) return;
      const scanner = new Html5Qrcode(id, {
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        useBarCodeDetectorIfSupported: true,
      });
      await scanner.start({ facingMode: "environment" }, { fps: 12 }, (text) => {
        if (closed) return;
        read(text);
      }, undefined);
      stop = () => void scanner.stop().then(() => scanner.clear()).catch(() => {});
      if (closed) stop();
    })().catch((e) => { if (!closed) fail(explain(e)); });

    return () => {
      closed = true;
      stop();
    };
  }, [id]);

  return <div id={id} className="scanner" />;
}

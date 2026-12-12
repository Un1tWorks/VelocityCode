"use client";

import { type RefObject, useSyncExternalStore } from "react";
import { tr } from "../i18n";
import "./install.css";

const t = {
  get cta() { return tr("Instalează", "Install"); },
  get close() { return tr("Închide", "Close"); },
  get iosTitle() { return tr("Instalează pe iPhone", "Install on iPhone"); },
  get ios() { return [tr("Apasă butonul de partajare din Safari.", "Tap the share button in Safari."), tr("Alege adăugarea pe ecranul principal.", "Choose to add it to the home screen."), tr("Confirmă. Aplicația apare lângă celelalte.", "Confirm. The app shows up next to your others.")]; },
  get iosNote() { return tr("Dacă nu vezi butonul de partajare, caută-l în meniul cu trei puncte. Dacă ai deschis pagina din Instagram sau WhatsApp, deschide-o întâi în Safari.", "If you can't see the share button, look in the three-dot menu. If you opened this page from Instagram or WhatsApp, open it in Safari first."); },
  get otherTitle() { return tr("Instalează aplicația", "Install the app"); },
  get other() { return [tr("Deschide meniul browserului.", "Open the browser menu."), tr("Alege instalarea aplicației sau adăugarea pe ecranul principal.", "Choose to install the app or add it to the home screen."), tr("Confirmă. Aplicația apare lângă celelalte.", "Confirm. The app shows up next to your others.")]; },
  get otherNote() { return tr("Dacă opțiunea lipsește, deschide pagina în Chrome sau Edge. Poate o ai deja instalată.", "If the option is missing, open the page in Chrome or Edge. You may already have it installed."); },
};

// Evenimentul există doar în Chrome, Edge și Samsung Internet.
type InstallPrompt = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

let pending: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pending = e as InstallPrompt;
    changed();
  });
  addEventListener("appinstalled", () => { pending = null; changed(); });
}

const isInstalled = () => matchMedia("(display-mode: standalone)").matches;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

export type Sheet = RefObject<HTMLDialogElement | null>;

export function InstallButton({ className, sheet }: { className: string; sheet: Sheet }) {
  const installed = useSyncExternalStore(subscribe, isInstalled, () => false);
  if (installed) return null;

  const install = async () => {
    const prompt = pending;
    if (!prompt) return sheet.current?.showModal();
    pending = null; // browserul permite o singură afișare per eveniment
    await prompt.prompt();
  };
  return <button type="button" className={className} onClick={install}>{t.cta}</button>;
}

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M8 10.5H5.5v10h13v-10H16" /></svg>
);
const AddIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM12 8v8M8 12h8" /></svg>
);
const MoreIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v.01M12 12v.01M12 19v.01" strokeWidth="3.5" /></svg>
);
const DoneIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);

export function InstallSheet({ ref }: { ref: Sheet }) {
  const apple = useSyncExternalStore(subscribe, isApple, () => false);
  const steps = apple
    ? [{ icon: <ShareIcon />, text: t.ios[0] }, { icon: <AddIcon />, text: t.ios[1] }, { icon: <DoneIcon />, text: t.ios[2] }]
    : [{ icon: <MoreIcon />, text: t.other[0] }, { icon: <AddIcon />, text: t.other[1] }, { icon: <DoneIcon />, text: t.other[2] }];

  return (
    <dialog ref={ref} className="sheet" aria-labelledby="pasi" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="sheet-in">
        <h2 id="pasi">{apple ? t.iosTitle : t.otherTitle}</h2>
        <ol>{steps.map((s) => <li key={s.text}>{s.icon}<span>{s.text}</span></li>)}</ol>
        <p>{apple ? t.iosNote : t.otherNote}</p>
        <div className="sheet-foot">
          <button type="button" onClick={() => ref.current?.close()}>{t.close}</button>
        </div>
      </div>
    </dialog>
  );
}

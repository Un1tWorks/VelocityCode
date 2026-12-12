"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "../logo";
import { site } from "./content";
import { tr } from "../i18n";
import { LangSwitch } from "../lang-root";

export function TopBar({ onLogo }: { onLogo: () => void }) {
  return (
    <header className="topbar">
      <a className="toplink" href={site.topLeft.href}>{site.topLeft.label}</a>
      <button type="button" className="logo" aria-label={tr(`${site.name}, pornește din nou lumina`, `${site.name}, turn the light on again`)} onClick={onLogo}><Logo /></button>
      <div className="toplink-end"><LangSwitch /><a className="toplink" href={site.topRight.href}>{site.topRight.label}</a></div>
    </header>
  );
}

type NavProps = { hidden: boolean; go: (to: string) => void };

export function SiteNav({ hidden, go }: NavProps) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const main = document.getElementById("continut");
    const opener = trigger.current;
    main?.setAttribute("inert", "");
    panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>("a, button");
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      main?.removeAttribute("inert");
      opener?.focus({ preventScroll: true });
    };
  }, [open, close]);

  return (
    <>
      <div className="scrim" data-open={open} onClick={close} aria-hidden="true" />

      <div className="dock" data-hidden={hidden} inert={open || hidden}>
        <a className="dock-cta" href="/app">{site.cta}</a>
        <button
          ref={trigger}
          type="button"
          className="dock-menu"
          aria-label={tr("Deschide meniul", "Open the menu")}
          aria-expanded={open}
          aria-controls="meniu"
          onClick={() => setOpen(true)}
        >
          <i /><i />
        </button>
      </div>

      <div
        ref={panel}
        id="meniu"
        className="menu"
        data-open={open}
        role="dialog"
        aria-modal="true"
        aria-label={tr("Meniu", "Menu")}
        inert={!open}
      >
        <nav aria-label={tr("Principal", "Main")}>
          <ul>
            {site.nav.map((l, i) => (
              <li key={l.label} style={{ "--i": i } as React.CSSProperties}>
                <button type="button" onClick={() => { close(); go(l.to); }}>{l.label}</button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="menu-foot">
          {site.contact.map((l) => (
            <a key={l.label} href={l.href} onClick={close}>{l.label}</a>
          ))}
        </div>
        <button type="button" className="menu-close" aria-label={tr("Închide meniul", "Close the menu")} onClick={close}>
          <i />
        </button>
      </div>
    </>
  );
}

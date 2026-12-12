"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { roles, site } from "./content";
import { Hero } from "./hero";
import { comesBack, Intro } from "./intro";
import { RoleScene } from "./role-scenes";
import { SiteNav } from "./site-nav";
import "../brand.css";
import "./site.css";

let seen = false; // intro-ul nu se reia când se schimbă limba
const markSeen = () => { seen = true; };
let drawn = false; // serverul și prima afișare folosesc scriptul din <Intro>; redesenarea pentru altă limbă nu poate
const markDrawn = () => { drawn = true; };

export function Landing() {
  const [view, setView] = useState<"hero" | "roles">("hero");
  const runway = useRef<HTMLDivElement>(null);
  const [intro, setIntro] = useState(() => ({ run: 0, on: !seen && !(drawn && comesBack()) }));
  const [fresh] = useState(() => !drawn);
  const inRoles = view === "roles";
  useEffect(markDrawn, []);

  // Primul gest de scroll declanșează tranziția; revenirea sus o inversează.
  useEffect(() => {
    const onScroll = () =>
      setView((v) => (v === "hero" ? (scrollY > 24 ? "roles" : v) : scrollY < 8 ? "hero" : v));
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  const go = useCallback((to: string) => {
    const end = (runway.current?.offsetHeight ?? 0) - innerHeight;
    scrollTo({ top: to === "roles" ? end : 0, behavior: "instant" });
  }, []);

  const endIntro = useCallback(() => { markSeen(); setIntro((v) => ({ ...v, on: false })); }, []);
  const replay = () => setIntro((v) => ({ run: v.run + 1, on: true }));

  return (
    <div className="site">
      {intro.on && <Intro key={intro.run} first={fresh && intro.run === 0} onDone={endIntro} />}
      <SiteNav hidden={inRoles} go={go} />
      <main id="continut">
        <div className="runway" ref={runway}>
          <div className="scene" data-view={view}>
            <div className="page">
              <div inert={inRoles} style={{ height: "100%" }}><Hero onLogo={replay} /></div>
              {inRoles && <button type="button" className="page-back" aria-label={site.back} onClick={() => go("top")} />}
            </div>
            <div className="deck" inert={!inRoles}>
              {roles.map((r, i) => {
                const Tag = r.href ? "a" : "article";
                return (
                  <Tag key={r.id} className="role" data-id={r.id} {...(r.href && { href: r.href })} style={{ "--i": i } as React.CSSProperties}>
                    <RoleScene id={r.id} />
                    <h2>{r.title}</h2>
                    {r.href && <svg className="role-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
                    <p>{r.text}</p>
                  </Tag>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

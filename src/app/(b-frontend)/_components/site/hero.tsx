import { site } from "./content";
import hand from "./hand.webp";
import { LedWall } from "./led-wall";
import { PhoneApp } from "./phone-app";
import { TopBar } from "./site-nav";

export function Hero({ onLogo }: { onLogo: () => void }) {
  return (
    <section className="hero">
      <LedWall />
      <TopBar onLogo={onLogo} />
      <div className="hero-copy">
        <h1>{site.hero.title}</h1>
        <p>{site.hero.text}</p>
      </div>
      <div className="rig">
        <div className="phone">
          <PhoneApp />
        </div>
        {/* Randare proprie în Blender; decupajul telefonului este deja în imagine. */}
        <img className="hand" src={hand.src} width={2000} height={2000} alt="" fetchPriority="high" />
      </div>
    </section>
  );
}

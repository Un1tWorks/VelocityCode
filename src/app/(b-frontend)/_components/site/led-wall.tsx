"use client";

import { useEffect, useRef } from "react";

// Perete LED de scenă: o grilă de puncte aprinsă de trei fascicule care se mișcă lent.
// Un click pe hero trimite o undă din locul atins.
const WAVE_MS = 2200;
const MAX_WAVES = 4;

export function LedWall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, raf = 0, last = 0, visible = true;
    let waves: { x: number; y: number; t: number }[] = [];

    const draw = (t: number) => {
      const gap = w < 700 ? 9 : 11;
      const s = t / 1000;
      ctx.clearRect(0, 0, w, h);
      const narrow = w < 900;
      const lights = [
        { x: (narrow ? 0.12 : 0.5) + Math.sin(s * 0.23) * 0.05, y: narrow ? 0.62 : 0.34, r: 0.5, c: [104, 78, 255] },
        { x: (narrow ? 0.95 : 0.93) + Math.sin(s * 0.19 + 2) * 0.04, y: narrow ? 0.5 : 0.42, r: 0.42, c: [255, 70, 52] },
        { x: 0.72 + Math.sin(s * 0.15 + 4) * 0.1, y: narrow ? 0.36 : 0.02, r: 0.34, c: [190, 60, 190] },
      ];
      const unit = Math.max(w, h * 0.9);
      waves = waves.filter((v) => t - v.t < WAVE_MS);
      const rings = waves.map((v) => {
        const a = Math.max(0, t - v.t) / WAVE_MS;
        return { x: v.x, y: v.y, r: (1 - (1 - a) ** 1.6) * unit * 1.05, width: 46 + a * 70, power: (1 - a) ** 1.3 };
      });
      for (let y = gap / 2; y < h; y += gap) {
        for (let x = gap / 2; x < w; x += gap) {
          let r = 0, g = 0, b = 0, sum = 0;
          for (const l of lights) {
            const dx = (x - l.x * w) / unit, dy = (y - l.y * h) / unit;
            const k = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / l.r);
            const v = k * k;
            r += l.c[0] * v; g += l.c[1] * v; b += l.c[2] * v; sum += v;
          }
          // Creasta undei împinge punctele în afară și le aprinde, inclusiv în zonele stinse.
          let px = x, py = y, crest = 0;
          for (const q of rings) {
            const dx = x - q.x, dy = y - q.y, dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const near = (dist - q.r) / q.width;
            if (near > 3 || near < -5) continue;
            const v = (Math.exp(-near * near) + 0.4 * Math.exp(-((near + 2.4) ** 2))) * q.power;
            crest += v;
            px += (dx / dist) * v * gap * 1.3;
            py += (dy / dist) * v * gap * 1.3;
          }
          if (crest > 0.01) {
            const mix = x / w, v = crest * 0.75;
            r += (104 + 151 * mix) * v; g += (78 - 8 * mix) * v; b += (255 - 203 * mix) * v; sum += v;
          }
          if (sum < 0.015) continue;
          const wave = 0.62 + 0.38 * Math.sin(x * 0.011 + y * 0.017 + Math.sin(y * 0.009 - s * 0.5) * 2.2 - s * 0.9);
          const lum = Math.min(1, sum * wave * 1.5 + crest * 0.6);
          const d = 1 + lum * (gap - 4.5);
          ctx.fillStyle = `rgba(${(r / sum) | 0},${(g / sum) | 0},${(b / sum) | 0},${(0.12 + lum * 0.88).toFixed(2)})`;
          ctx.fillRect(px - d / 2, py - d / 2, d, d);
        }
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 400 && document.querySelector(".intro:not([hidden])")) return; // intro-ul are prioritate
      if (t - last < (waves.length ? 15 : 40)) return; // fluid cât trece unda, economic în rest
      last = t;
      draw(t);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden && !reduced.matches) raf = requestAnimationFrame(loop);
      else draw(4000);
    };
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(last || 4000);
    });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });

    const hero = canvas.parentElement;
    const splash = (e: MouseEvent) => {
      if (reduced.matches || (e.target as Element).closest("a, button")) return;
      const box = canvas.getBoundingClientRect();
      waves = [...waves.slice(1 - MAX_WAVES), { x: e.clientX - box.left, y: e.clientY - box.top, t: performance.now() }];
    };

    hero?.addEventListener("click", splash);
    resize.observe(canvas);
    seen.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      hero?.removeEventListener("click", splash);
      resize.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return <canvas ref={ref} className="led" aria-hidden="true" />;
}

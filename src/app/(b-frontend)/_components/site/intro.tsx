"use client";

import { useEffect, useRef } from "react";
import { B, BEAM, BODY, BULB, FINS, HOOK, O, P, RING, TAG, VIEW } from "../logo-paths";
import "./intro.css";

// Rulează înainte de prima afișare, fără pâlpâire. Intro-ul apare la intrare și la refresh,
// dar nu când te întorci din aplicație.
const SKIP = `try{var n=performance.getEntriesByType("navigation")[0].type;if(n=="back_forward"||(n=="navigate"&&document.referrer.indexOf(location.origin+"/")==0))document.currentScript.previousElementSibling.hidden=true}catch(e){}`;

/** Aceeași regulă, pentru când pagina e redesenată în altă limbă. */
export const comesBack = () => {
  const { type } = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
  return type === "back_forward" || (type === "navigate" && document.referrer.startsWith(`${location.origin}/`));
};

// Momentele animației, în milisecunde.
const LETTERS = 250; // B și P se aprind
const SWITCH = 1250; // becul clipește
const ON = 1650; // lumina coboară
const HOP = 2050; // literele sar pe rând
const FLY = 3400; // logo-ul pleacă spre bară
const END = 4300;

const STEP = 5; // distanța dintre leduri, în unitățile desenului
const SHAPES = [B, O, P, TAG];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2);
const rgb = (stops: number[][], v: number) => {
  const i = Math.min(stops.length - 2, Math.floor(v * (stops.length - 1))), k = v * (stops.length - 1) - i;
  return stops[i].map((c, n) => Math.round(c + (stops[i + 1][n] - c) * k)).join();
};
const LETTER = [[138, 116, 255], [255, 98, 176], [255, 106, 69]];
const LIGHT = [[255, 224, 138], [255, 185, 50], [255, 185, 50]];
const COLORS = Array.from({ length: 25 }, (_, i) => rgb(LETTER, i / 24));
const LIGHTS = Array.from({ length: 13 }, (_, i) => rgb(LIGHT, i / 12));

/** `shape` este indexul din SHAPES, sau -1 pentru fascicul. */
type Dot = { x: number; y: number; shape: number; far: number; seed: number };

function readDots(ctx: CanvasRenderingContext2D): Dot[] {
  ctx.resetTransform(); // isPointInPath mută conturul după transformarea curentă
  const shapes = SHAPES.map((d) => new Path2D(d)), beam = new Path2D(BEAM);
  const o = STEP / 3;
  const inside = (p: Path2D, x: number, y: number) =>
    [[0, 0], [-o, -o], [o, -o], [-o, o], [o, o]].filter(([i, j]) => ctx.isPointInPath(p, x + i, y + j)).length >= 3;
  const letters: Dot[] = [], light: Dot[] = [];
  for (let y = VIEW.y; y < VIEW.y + VIEW.h; y += STEP) {
    for (let x = VIEW.x; x < VIEW.x + VIEW.w; x += STEP) {
      const dot = { x, y, shape: -1, far: Math.hypot(x - BULB.x, y - BULB.y), seed: ((x * 7 + y * 13) % 29) / 29 };
      const shape = shapes.findIndex((p) => inside(p, x, y));
      if (shape >= 0) letters.push({ ...dot, shape });
      if (inside(beam, x, y)) light.push(dot);
    }
  }
  return [...letters, ...light]; // lumina se desenează peste litere
}

/**
 * B și P pornesc întregi și colorate; O și -IT! sunt leduri stinse.
 * Reflectorul se aprinde, iar literele devin negre exact unde le atinge lumina.
 */
export function Intro({ first, onDone }: { first: boolean; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = box.current, canvas = ref.current, ctx = canvas?.getContext("2d");
    if (!root || root.hidden || !canvas || !ctx) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dots = readDots(ctx);
    const shapes = SHAPES.map((d) => new Path2D(d));
    const [beam, body, ring, fins] = [BEAM, BODY, RING, FINS].map((d) => new Path2D(d));
    // Scântei: leduri aruncate din reflector când pornește lumina.
    const sparks = Array.from({ length: 46 }, (_, i) => {
      const a = i * 2.399, v = 0.22 + ((i * 37) % 23) / 60;
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.2, size: 4 + (i % 4) * 1.6, color: i % 4 ? COLORS[(i * 5) % 25] : LIGHTS[6] };
    });
    const home = document.querySelector(".logo");
    const start = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      const t = now - start;
      if (t >= END) return onDone();
      raf = requestAnimationFrame(draw);

      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = root.clientWidth, h = root.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      // Din centrul ecranului până exact peste logo-ul din bară.
      const fly = ease(clamp((t - FLY) / (END - FLY - 60)));
      const size = Math.min(w * 0.88, 720, (h * 0.74) / (VIEW.h / VIEW.w));
      const to = home?.getBoundingClientRect() ?? { left: w / 2, top: 0, width: 0 };
      const mix = (a: number, b: number) => a + (b - a) * fly;
      const k = mix(size, to.width) / VIEW.w;
      const left = mix((w - size) / 2, to.left), top = mix((h - (size * VIEW.h) / VIEW.w) / 2, to.top);

      // Becul prinde greu: două clipiri scurte, apoi rămâne aprins.
      const s = t - SWITCH;
      const power = s < 0 ? 0 : s < 70 ? 0.8 : s < 190 ? 0.04 : s < 260 ? 0.95 : s < ON - SWITCH ? 0.12 : clamp((t - ON) / 90);
      const front = t < ON ? (power > 0.5 ? 900 : 0) : clamp((t - ON) / 480) * 640;
      const shock = (t - ON) * 0.95;
      // B, O, P, apoi -IT!: o săritură mare și una mică.
      const hop = SHAPES.map((_, i) => {
        const u = t - HOP - i * 130;
        return u < 0 ? 0 : u < 300 ? -30 * Math.sin((Math.PI * u) / 300) : u < 480 ? -9 * Math.sin((Math.PI * (u - 300)) / 180) : 0;
      });

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1 - clamp((t - FLY - 100) / 650);
      ctx.fillStyle = "#060409";
      ctx.fillRect(0, 0, w, h);

      // Lumina se simte și în jur, nu doar pe litere.
      const gx = left + (332 - VIEW.x) * k, gy = top + (110 - VIEW.y) * k;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, 430 * k);
      glow.addColorStop(0, "rgba(255,185,50,.24)");
      glow.addColorStop(1, "rgba(255,185,50,0)");
      ctx.globalAlpha = power * (1 - fly);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (left - VIEW.x * k), dpr * (top - VIEW.y * k));
      const radius = 2.15 + fly * 1.6; // în zbor punctele se unesc și devin logo-ul plin

      // Ledurile cu aceeași culoare se umplu dintr-o singură trecere, ca să meargă și pe telefoane slabe.
      const off = new Map<number, Path2D>(), color = new Map<string, Path2D>(), light = new Map<string, Path2D>();
      const led = <K,>(group: Map<K, Path2D>, key: K, x: number, y: number, r: number) => {
        let path = group.get(key);
        if (!path) group.set(key, (path = new Path2D()));
        path.moveTo(x + r, y);
        path.arc(x, y, r, 0, 7);
      };
      for (const d of dots) {
        const lit = d.far < front ? power : 0;
        const side = d.shape === 0 || d.shape === 2;
        const on = side
          ? clamp((t - LETTERS - (d.x - VIEW.x) * 1.3 - d.seed * 160) / 120) * (0.9 + 0.1 * Math.sin(t * 0.006 + d.seed * 20) * (1 - fly))
          : lit;
        let { x, y } = d, r = radius;

        // Unda de pornire împinge ledurile din calea ei.
        const crest = t > ON ? Math.exp(-(((d.far - shock) / 42) ** 2)) * (1 - clamp((t - ON) / 900)) : 0;
        if (crest > 0.01) {
          x += ((d.x - BULB.x) / d.far) * crest * 13;
          y += ((d.y - BULB.y) / d.far) * crest * 13;
          r += crest * 1.3;
        }

        if (d.shape < 0) {
          if (on > 0.01) led(light, `rgba(${LIGHTS[Math.round(clamp(d.far / 310) * 12)]},${Math.round(on * 12) / 12})`, x, y, r);
          continue;
        }
        // Led stins: se ghicește forma literei, fără culoare.
        const alpha = Math.round(clamp((t - 80) / 400) * 0.26 * (1 - on) * 50) / 50;
        if (alpha) led(off, alpha, d.x, d.y, 1.75);
        if (on > 0.01 && d.shape < 3) led(color, `rgba(${COLORS[Math.round(clamp((d.x - 134) / 439) * 24)]},${Math.round(on * 12) / 12})`, x, y + hop[d.shape], r);
      }
      const paint = (group: Map<string, Path2D>) => group.forEach((path, c) => { ctx.fillStyle = c; ctx.fill(path); });
      ctx.fillStyle = "#8d86a0";
      off.forEach((path, alpha) => { ctx.globalAlpha = alpha; ctx.fill(path); });
      ctx.globalAlpha = 1;
      paint(color);
      paint(light);

      // Unde bate lumina, literele sunt negre și pline.
      if (power > 0.01) {
        ctx.save();
        ctx.clip(beam);
        ctx.beginPath();
        ctx.arc(BULB.x, BULB.y, front, 0, 7);
        ctx.clip();
        ctx.globalAlpha = power;
        ctx.fillStyle = "#0b0912";
        shapes.forEach((path, i) => {
          ctx.translate(0, hop[i]);
          ctx.fill(path);
          ctx.translate(0, -hop[i]);
        });
        ctx.restore();
      }

      const age = t - ON;
      if (age > 0 && age < 1500) {
        ctx.globalAlpha = 1 - age / 1500;
        for (const p of sparks) {
          ctx.fillStyle = `rgb(${p.color})`;
          ctx.fillRect(BULB.x + p.vx * age, BULB.y + p.vy * age + 0.00042 * age * age, p.size, p.size);
        }
      }
      // Reflectorul atârnă de sus. Stins i se vede doar conturul, aprins prinde culoare.
      const seen = clamp((t - 80) / 500);
      ctx.lineCap = "round";
      ctx.globalAlpha = seen * (1 - clamp(fly * 3));
      ctx.strokeStyle = "#3a3354";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(HOOK.x, HOOK.y);
      ctx.lineTo(HOOK.x, VIEW.y - top / k);
      ctx.stroke();
      ctx.globalAlpha = seen;
      ctx.lineWidth = 2;
      for (const part of [body, ring]) {
        ctx.fillStyle = "#110d19";
        ctx.fill(part);
        ctx.strokeStyle = "#5a5080";
        ctx.stroke(part);
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#3a3354";
      ctx.stroke(fins);
      ctx.globalAlpha = power;
      ctx.fillStyle = "#f5f0f7";
      ctx.fill(body);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#b7abdf";
      ctx.stroke(fins);
      ctx.fillStyle = "#ff6a45";
      ctx.fill(ring);
    };

    const onScroll = () => { if (scrollY > 24) onDone(); };
    addEventListener("scroll", onScroll, { passive: true });
    root.style.background = "none";
    draw(start);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
    };
  }, [onDone]);

  return (
    <>
      <div ref={box} className="intro" aria-hidden="true" onClick={onDone} suppressHydrationWarning>
        <canvas ref={ref} />
      </div>
      {first && <script dangerouslySetInnerHTML={{ __html: SKIP }} />}
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { add, type Light, noise, type Paint, renderLed, rgb, VIOLET } from "./led";
import { locale, tr } from "../i18n";

// Lumea jocului Drop, desenată toată din LED-uri: scena de pe dig, apa de sub ea și globul care cade.
// Un LED înseamnă 4 metri pe înălțime.

export const BOTTOM = 7000;
export type Ball = "disco" | "vinil" | "boxa" | "meduza";
export type Dive = {
  /** Adâncimea spre care cade globul. */
  to: number;
  /** Al doilea glob, la 1 la 1. */
  rival?: number;
  ball: Ball;
  /** Cu petrecerea de pe fund. La Nesfârșit nu există fund. */
  floor: boolean;
  /** Lovitura de lumină de la ultimul răspuns. */
  hit?: { grade: number; at: number };
};

const { sin, cos, hypot, exp, abs, max, min, floor, atan2, PI } = Math;
const STEP = 4, COLS = 54;
const BLUE = rgb("#2a6bff"), PINK = rgb("#ff5cc0"), RED = rgb("#ff4634"), AMBER = rgb("#ffb03a"), WHITE = rgb("#fff4ee"), CYAN = rgb("#4fe0ff");
export const gradeColors = ["#8f86a3", "#8f9dff", "#4fe0ff", "#b48bff", "#ff7ccb", "#ffb03a", "#ffffff"];
const gradeLight = gradeColors.map(rgb);

/** Apa trece din violet în albastru, apoi se încălzește spre petrecerea de pe fund. */
const water: [number, Light][] = [[0, VIOLET], [1500, BLUE], [3200, rgb("#3f35c9")], [4700, rgb("#a032c8")], [6100, PINK], [7000, RED]];
function tint(m: number, out: Light) {
  const at = BOTTOM - abs((max(0, m) % (2 * BOTTOM)) - BOTTOM); // sub fund, culorile se întorc
  const i = max(1, water.findIndex((w) => w[0] >= at)), [m0, a] = water[i - 1], [m1, b] = water[i], k = (at - m0) / (m1 - m0);
  for (let n = 0; n < 3; n++) out[n] = a[n] + (b[n] - a[n]) * k;
}
const wave = (m: number, p: number) => sin(m * 0.011 + p) * 0.09 + sin(m * 0.031 + p * 3) * 0.05 + sin(m * 0.0043 + p * 7) * 0.11;
/** Unde începe peretele de stâncă, în stânga (-1) și în dreapta (1). */
const cliffs = (m: number, side: number) => side * (0.74 + wave(m, side > 0 ? 2.1 : 0));

const sprites = [
  ["001111100", "011111110", "111111111", "111111111", "010101010", "101010101", "010100010", "001010100"],
  ["1000111100", "1101111110", "0111111011", "1101111111", "1000111100"],
  ["0001111", "0001001", "0001001", "0111011", "1111111", "0110110"],
  ["100111001", "010111010", "001111100", "111010111", "001111100", "010101010"],
];

function painter(s: { d: number; r: number }, dive: Dive, at: number): Paint {
  // Tot ce ține de un rând se calculează o singură dată.
  const c0: Light = [0, 0, 0];
  let m = 0, row = 0, left = 0, right = 0, rays = 0, y = 0, beast: string[] | null = null, bx = 0, by = 0, back = false, beastLight: Light = CYAN;
  let trail = 0, hitAge = 9;
  return (c, o) => {
    const { t, cols, rows } = c;
    if (c.i === 0) {
      const mid = floor(rows * at);
      row = floor(s.d / STEP) + c.j - mid;
      m = row * STEP;
      y = (c.j + 0.5 - rows * at) / (cols / 2);
      tint(m, c0);
      left = cliffs(m, -1); right = cliffs(m, 1);
      rays = exp(-max(0, m) / 1100);
      const band = floor(m / 190), seed = noise(band + 0.37);
      beast = null;
      if (m > 60 && seed > 0.15) {
        const kind = floor(seed * 40) % 4, art = sprites[kind];
        by = floor((m - (band * 190 + 50 + seed * 60 + sin(t * 1.3 + band) * 6)) / STEP);
        back = noise(band + 9.1) > 0.5;
        const way = ((noise(band + 4.2) * 3 + t * (0.03 + noise(band) * 0.05)) % 1) * cols * 1.3 - cols * 0.15;
        bx = floor(back ? cols - way : way);
        if (by >= 0 && by < art.length) beast = art;
        beastLight = [CYAN, PINK, AMBER, WHITE][(kind + band) % 4];
      }
      if (c.j === 0) { trail = (s.r / STEP - floor(s.d / STEP)) / (cols / 2); hitAge = dive.hit ? (performance.now() - dive.hit.at) / 1000 : 9; }
    }

    const { x } = c;
    if (m < 0) {
      // Deasupra apei: reflectoarele scenei și publicul de pe dig.
      const up = -m / STEP;
      for (let n = 0; n < 6; n++) {
        const a = sin(t * 0.55 + n * 1.9) * 0.55, off = abs(x - (n - 2.5) * 0.3 - sin(a) * up * 0.034);
        add(o, n < 3 ? VIOLET : RED, exp(-((off / (0.035 + up * 0.0016)) ** 2)) * max(0, 1 - up / 72) * 0.9);
      }
      const head = 5.5 + sin(c.i * 1.7) * 1.4 + abs(sin(t * 4.2 + c.i * 0.6)) * 1.6;
      if (up < head) { o[0] *= 0.12; o[1] *= 0.12; o[2] *= 0.12; if (up > head - 1.4) add(o, PINK, 0.4); }
      else add(o, PINK, exp(-(up - head) * 0.2) * 0.3);
    } else {
      const wall = x < left || x > right;
      if (wall) {
        const edge = x < left ? left - x : x - right, grain = noise(c.i * 7.3 + row * 3.1);
        add(o, c0, 0.2 + grain * 0.3 + (edge < 0.05 ? 0.75 : exp(-edge * 8) * 0.3)); if (edge < 0.05) add(o, WHITE, 0.18);
      } else {
        add(o, c0, 0.13 + rays * 0.12 + max(0, sin(x * 5 + m * 0.006 + sin(t * 0.3) * 1.2)) ** 6 * (0.12 + rays * 0.6));
        add(o, WHITE, max(0, sin(c.i * 0.7 + sin(row * 0.45 + t) * 2) * sin(row * 0.6 - t * 1.1)) ** 5 * exp(-m / 130) * 0.5);
        if (noise(c.i * 17.1 + row * 5.7) > 0.991) add(o, c0, 0.5 + 0.4 * sin(t * 2 + c.i)); // plancton
      }
      if (m < STEP * 2) add(o, WHITE, 0.7 + 0.3 * sin(c.i * 0.8 + t * 3));
      if (beast) { const a = beast[by], k = back ? a.length - 1 - (c.i - bx) : c.i - bx; if (a[k] === "1") add(o, beastLight, 0.85); }

      if (dive.floor && m > BOTTOM - 900) {
        // Petrecerea de pe fund: egalizatorul și lumina care urcă.
        const near = (m - BOTTOM + 900) / 900, n = c.i >> 2;
        add(o, AMBER, near ** 3 * 0.35 * (0.6 + 0.4 * sin(t * 6)));
        const high = 70 + 170 * abs(sin(t * (2.1 + noise(n) * 2.4) + n));
        if (m > BOTTOM - high && c.i % 4 < 3) { o[0] = o[1] = o[2] = 0; add(o, n % 2 ? PINK : AMBER, 1); }
        if (m > BOTTOM) { o[0] = o[1] = o[2] = 0; add(o, WHITE, m < BOTTOM + STEP * 2 ? 1 : 0.06); }
      }
    }

    // Globul: razele, petele de lumină de pe pereți și corpul lui.
    const r = hypot(x, y), a = atan2(y, x);
    const beam = max(0, cos(a * 7 + t * 0.7)) ** 18 * exp(-r * 1.1), fleck = max(0, sin(a * 17 - t * 0.9) * sin(r * 21 + t * 0.5)) ** 3 * exp(-r * 0.9);
    add(o, WHITE, (beam * 0.8 + fleck * 0.95) * (m < 0 ? 0.35 : 1));
    if (hitAge < 1.8 && dive.hit) {
      const ring = exp(-(((r - hitAge * 1.5) / 0.1) ** 2)) + exp(-(((r - hitAge * 0.9) / 0.07) ** 2)) * 0.7;
      add(o, gradeLight[dive.hit.grade], (ring * 1.3 + exp(-r * 3) * 0.5) * (1 - hitAge / 1.8) * min(1, dive.hit.grade / 2));
    }
    if (dive.rival !== undefined) body(o, x - 0.42, y - trail, 0.13, "disco", t, RED);
    body(o, x, y, 0.23, dive.ball, t, null);
  };
}

/** Corpul care cade. Adversarul are același glob, dar roșu. */
function body(o: Light, x: number, y: number, size: number, ball: Ball, t: number, stain: Light | null) {
  const px = x / size, py = y / size, r = hypot(px, py);
  if (ball === "boxa") {
    if (abs(px) > 0.85 || abs(py) > 1.15) return;
    o[0] = o[1] = o[2] = 0;
    const thump = 0.55 + 0.45 * abs(sin(t * 6.4)), cone = hypot(px, py - 0.35), top = hypot(px, py + 0.65);
    add(o, VIOLET, 0.45);
    if (cone < 0.68) { o[0] = o[1] = o[2] = 0; add(o, PINK, cone < 0.3 ? thump : 0.12); if (cone > 0.5) add(o, WHITE, 0.9); }
    if (top < 0.3) add(o, AMBER, thump);
    return;
  }
  if (ball === "meduza") {
    if (py > 0.25) { if (py < 1.7 && abs(px) < 0.85 && abs(sin(px * 7 + sin(py * 4 - t * 4) * 0.8)) > 0.75) add(o, CYAN, 1 - py * 0.4); return; }
    if (r > 1) return;
    o[0] = o[1] = o[2] = 0;
    add(o, CYAN, 0.5 + 0.5 * r); add(o, WHITE, max(0, 1 - hypot(px + 0.35, py + 0.45) * 2));
    return;
  }
  if (r > 1) return;
  o[0] = o[1] = o[2] = 0;
  if (ball === "vinil") {
    add(o, WHITE, (r > 0.86 ? 0.85 : 0.26 + 0.14 * abs(sin(r * 16))) + max(0, cos(atan2(py, px) * 2 + t * 2.4)) ** 6 * 0.7);
    if (r < 0.42) { o[0] = o[1] = o[2] = 0; add(o, RED, r < 0.13 ? 0 : 1); }
    return;
  }
  const z = Math.sqrt(1 - r * r), lon = Math.asin(max(-1, min(1, px / max(0.2, Math.sqrt(1 - py * py))))) + t * 0.7;
  const tile = noise(floor((lon / PI) * 9) * 3.3 + floor(py * 5) * 11.7), flash = tile > 0.5 ? 1.1 : 0.62;
  const shade = 0.35 + z * 0.75;
  if (stain) return add(o, stain, flash * shade);
  add(o, tile > 0.8 ? PINK : tile < 0.2 ? VIOLET : WHITE, flash * shade);
}

/** Un glob singur, pentru alegerea din meniu. */
export const ballAlone = (ball: Ball): Paint => (c, o) => body(o, c.x, c.y + (ball === "meduza" ? 0.3 : 0), ball === "meduza" ? 0.62 : 0.8, ball, c.t, null);

/** Ce vezi pe drum, în stânga riglei. */
const sights = (): [number, string][] => [
  [80, tr("Aici cad brățările", "Wristbands end up here")], [260, tr("Se mai aude doar basul", "Only the bass gets this far")], [520, tr("Un telefon încă filmează", "A phone, still filming")], [900, tr("Pana chitaristului", "The guitarist's pick")], [1400, tr("Meduză cu bilet VIP", "Jellyfish with a VIP ticket")],
  [2100, tr("Aici nu mai ai semnal", "No signal from here on")], [2900, tr("Boxa de la ediția trecută", "A speaker from last year")], [3700, tr("Mai jos nu a filmat nimeni", "Nobody has filmed below this")], [4600, tr("Se vede o lumină", "There's a light")], [5500, tr("Se aude altă muzică", "Different music down here")], [6300, tr("Cineva numără până la trei", "Someone counts to three")],
];
const metres = (m: number) => `${Math.round(m).toLocaleString(locale())} m`;

/** `dive` e citit la fiecare cadru, fără randări React. */
export function Abyss({ dive, at = 0.6, ruler = false }: { dive: React.RefObject<Dive>; at?: number; ruler?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current, g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const s = { d: dive.current.to, r: dive.current.rival ?? 0 };
    const font = getComputedStyle(canvas).fontFamily;
    let w = 0, h = 0, frame = 0, last = performance.now(), cost = 0, seen = true;

    const marks = () => {
      const line = h * at, px = w / COLS / STEP;
      g.textBaseline = "middle";
      g.textAlign = "right";
      g.font = `600 12px ${font}`;
      for (let m = Math.max(0, Math.ceil((s.d - line / px) / 100) * 100); m < s.d + (h - line) / px; m += 100) {
        const y = line + (m - s.d) * px;
        if (abs(y - line) < 16) continue;
        g.fillStyle = "rgb(11 9 18 / .72)"; g.fillRect(w - 62, y - 10, 46, 20);
        g.fillStyle = "#e9e2f2"; g.fillText(metres(m), w - 20, y);
        g.fillRect(w - 12, y - 1, 12, 2);
      }
      g.fillStyle = "#ff5a45"; g.fillRect(w - 74, line - 13, 74, 26);
      g.fillStyle = "#1c0710"; g.font = `700 14px ${font}`; g.fillText(metres(s.d), w - 10, line + 1);
      g.textAlign = "left"; g.font = `600 13px ${font}`;
      for (const [m, text] of sights()) {
        const y = line + (m - s.d) * px;
        if (y < line + 40 || y > h + 20) continue;
        g.fillStyle = "rgb(11 9 18 / .78)"; g.fillRect(10, y - 13, g.measureText(text).width + 20, 26);
        g.fillStyle = "#fff"; g.fillText(text, 20, y + 1);
      }
    };

    // Culoarea apei sub LED-uri, apoi stânca, mai închisă, ca peretele să nu fie negru.
    const sea = (v: Dive) => {
      const px = w / COLS / STEP, line = h * at, c: Light = [0, 0, 0], at0 = s.d - line / px;
      const shade = (m: number, k: number) => { tint(m, c); return `rgb(${c.map((n) => (n * 255 * k) | 0).join(" ")})`; };
      const top = max(0, (0 - at0) * px), end = v.floor ? min(h, (BOTTOM - at0) * px) : h;
      if (top < h) {
        const g1 = g.createLinearGradient(0, top, 0, h), deep = (y: number) => 0.2 + 0.24 * exp(-abs(y - line) / (h * 0.36));
        for (let i = 0; i <= 6; i++) { const y = top + ((h - top) * i) / 6; g1.addColorStop(i / 6, shade(at0 + y / px, deep(y))); }
        g.fillStyle = g1;
        g.fillRect(0, top, w, end - top);
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(side < 0 ? 0 : w, top);
          for (let y = top; y <= end; y += 8) g.lineTo(((cliffs(floor((at0 + y / px) / STEP) * STEP, side) + 1) * w) / 2, y);
          g.lineTo(side < 0 ? 0 : w, end);
          g.fillStyle = "rgb(11 9 18 / .72)";
          g.fill();
        }
      }
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      // Pe un telefon slab desenăm mai rar, ca scrisul să rămână fluid.
      if (!seen || !w || now - last < max(30, cost * 2)) return;
      const began = performance.now();
      const dt = min(0.3, (now - last) / 1000), v = dive.current;
      last = now;
      const ease = calm.matches ? 1 : 1 - exp(-dt * 2.2);
      const move = (from: number, to: number) => (abs(to - from) < 1 ? to : from + (to - from) * ease);
      s.d = move(s.d, v.to); s.r = move(s.r, v.rival ?? 0);
      g.clearRect(0, 0, w, h);
      sea(v);
      renderLed(g, w, h, COLS, painter(s, v, at), calm.matches ? 4 : now / 1000);
      if (ruler) marks();
      cost += (performance.now() - began - cost) * 0.1;
    };
    const resize = new ResizeObserver(() => {
      const dpr = min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    resize.observe(canvas); sight.observe(canvas);
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); sight.disconnect(); };
  }, [dive, at, ruler]);

  return <canvas ref={ref} className="led" aria-hidden="true" />;
}

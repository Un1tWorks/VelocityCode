"use client";

import { useEffect, useRef } from "react";

// Același perete LED ca pe site: pătrate care cresc și se aprind după cât de multă lumină primesc.
// O „pictură” primește un punct de pe perete și adaugă lumină în `o` (roșu, verde, albastru, 0..1).

export type Cell = { x: number; y: number; i: number; j: number; cols: number; rows: number; t: number };
export type Light = [number, number, number];
export type Paint = (c: Cell, o: Light) => void;

export const rgb = (hex: string): Light => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Light;
export const VIOLET = rgb("#684eff"), RED = rgb("#ff4634"), PINK = rgb("#ff5cc0"), WHITE = rgb("#fff4ee");

const { sin, cos, hypot, exp, abs, max, min, floor } = Math;
const clamp = (v: number) => max(0, min(1, v));
export const noise = (n: number) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };
export const add = (o: Light, c: Light, k: number) => { if (k > 0) { o[0] += c[0] * k; o[1] += c[1] * k; o[2] += c[2] * k; } };
const dim = (o: Light, k: number) => { o[0] *= k; o[1] *= k; o[2] *= k; };

/** Desenează un cadru. Merge și în afara ecranului, de exemplu pe afișul de selfie. */
export function renderLed(g: CanvasRenderingContext2D, w: number, h: number, cols: number, paint: Paint, t: number) {
  const gap = w / cols, rows = Math.ceil(h / gap), o: Light = [0, 0, 0];
  const c: Cell = { x: 0, y: 0, i: 0, j: 0, cols, rows, t };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      o[0] = o[1] = o[2] = 0;
      c.i = i; c.j = j;
      c.x = (i + 0.5 - cols / 2) / (cols / 2);
      c.y = (j + 0.5 - h / gap / 2) / (cols / 2);
      paint(c, o);
      const top = max(o[0], o[1], o[2]);
      if (top < 0.02) continue;
      const lum = min(1, top), d = gap * (0.14 + lum * 0.62), k = 255 / top;
      g.fillStyle = `rgba(${(o[0] * k) | 0},${(o[1] * k) | 0},${(o[2] * k) | 0},${(0.14 + lum * 0.86).toFixed(2)})`;
      g.fillRect((i + 0.5) * gap - d / 2, (j + 0.5) * gap - d / 2, d, d);
    }
  }
}

/** `live` mișcă imaginea; fără el se desenează un singur cadru. */
export function Led({ paint, cols = 56, live = false }: { paint: Paint; cols?: number; live?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  const redraw = useRef(() => {});
  useEffect(() => { latest.current = paint; if (!live) redraw.current(); }, [paint, live]);

  useEffect(() => {
    const canvas = ref.current, g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, frame = 0, last = 0, seen = true;
    const draw = () => {
      if (!w || !h) return;
      g.clearRect(0, 0, w, h);
      renderLed(g, w, h, cols, latest.current, live && !calm.matches ? performance.now() / 1000 : 4);
    };
    redraw.current = draw;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!seen || now - last < (calm.matches ? 1000 : 38)) return;
      last = now;
      draw();
    };
    const resize = new ResizeObserver(() => {
      const dpr = min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    });
    const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    resize.observe(canvas);
    sight.observe(canvas);
    if (live) frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); sight.disconnect(); };
  }, [cols, live]);

  return <canvas ref={ref} className="led" aria-hidden="true" />;
}

/** Valul de lumină din fundal, cel de pe site. */
const wash = (c: Cell, o: Light, a: Light, b: Light, k = 1) => {
  const px = c.i * 9, py = c.j * 9, s = c.t;
  const wave = 0.5 + 0.5 * sin(px * 0.011 + py * 0.017 + sin(py * 0.009 - s * 0.5) * 2.2 - s * 0.9);
  const l = max(0, 1 - hypot(c.x + 1.05, c.y - 0.45) / 1.25), r = max(0, 1 - hypot(c.x - 1.1, c.y + 0.1) / 1.2);
  add(o, a, l * l * wave * 1.1 * k);
  add(o, b, r * r * wave * 1.1 * k);
};

/* Cifre pe perete ---------------------------------------------------------- */

const glyphs: Record<string, string[]> = {
  "0": ["01110", "11011", "11011", "11011", "11011", "11011", "01110"], "1": ["00110", "01110", "00110", "00110", "00110", "00110", "01111"],
  "2": ["11110", "00011", "00011", "01110", "11000", "11000", "11111"], "3": ["11110", "00011", "00011", "01110", "00011", "00011", "11110"],
  "4": ["11011", "11011", "11011", "11111", "00011", "00011", "00011"], "5": ["11111", "11000", "11000", "11110", "00011", "00011", "11110"],
  "6": ["01110", "11000", "11000", "11110", "11011", "11011", "01110"], "7": ["11111", "00011", "00011", "00110", "00110", "01100", "01100"],
  "8": ["01110", "11011", "11011", "01110", "11011", "11011", "01110"], "9": ["01110", "11011", "11011", "01111", "00011", "00011", "01110"],
  ":": ["0", "1", "1", "0", "1", "1", "0"], "/": ["001", "001", "010", "010", "010", "100", "100"],
};

/** Scrie cifre din LED-uri. `at` e centrul pe înălțime (0..1), `scale` câte LED-uri are un punct din cifră. */
function digits(text: string, at: number, scale: number): Paint {
  const signs = [...text].map((ch) => glyphs[ch]);
  const gw = signs.reduce((n, g) => n + (g[0].length + 1) * scale, -scale) + 4, gh = 7 * scale + 4;
  const grid = new Uint8Array(gw * gh), dots: [number, number][] = [];
  let left = 2;
  for (const g of signs) {
    g.forEach((line, y) => [...line].forEach((on, x) => {
      if (on === "1") for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) dots.push([left + x * scale + a, 2 + y * scale + b]);
    }));
    left += (g[0].length + 1) * scale;
  }
  // În jurul cifrelor peretele se stinge, ca să se citească.
  for (const [x, y] of dots) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) grid[(y + b) * gw + x + a] ||= 1;
  for (const [x, y] of dots) grid[y * gw + x] = 2;
  return (c, o) => {
    const x = c.i - Math.round((c.cols - gw) / 2), y = c.j - Math.round(c.rows * at - gh / 2);
    if (x < 0 || y < 0 || x >= gw || y >= gh) return;
    const v = grid[y * gw + x];
    if (v) dim(o, 0);
    if (v === 2) add(o, WHITE, 1.1);
  };
}

/* Show și joc -------------------------------------------------------------- */

const sweep = (o: Light, f: number, k: number) => { add(o, VIOLET, (1 - f) * k); add(o, RED, f * k); add(o, PINK, f * (1 - f) * 1.6 * k); };

/** Peretele din afișul de selfie, în culorile artistului. */
export const duo = (a: string, b: string): Paint => { const l = rgb(a), r = rgb(b); return (c, o) => wash(c, o, l, r, 1.2); };

/** Publicul văzut de pe scenă: fiecare punct e un telefon. `at` spune ce culoare au telefoanele de la stânga (0) la dreapta (1). */
export const audience = (at: (x: number) => Light, edge: number): Paint => (c, o) => {
  const f = (c.i + 0.5) / c.cols, v = (c.j + 0.5) / c.rows, l = at(f);
  if (v < edge) {
    const k = v / edge;
    for (let i = 0; i < 5; i++) {
      const root = 0.1 + i * 0.2, way = root + sin(c.t * 0.5 + i * 1.7) * 0.16 * (1 - k);
      add(o, l, max(0, 1 - abs(f - way) * 20) * k * k * 0.5);
    }
    if (c.j === floor(edge * c.rows) - 1) add(o, WHITE, 0.8);
    return;
  }
  const depth = (v - edge) / (1 - edge), seed = noise(c.i * 7.3 + c.j * 31.7);
  const held = seed > 0.62 - depth * 0.2;
  add(o, l, held ? (0.3 + 0.7 * depth) * (0.75 + 0.25 * sin(c.t * 1.6 + seed * 40)) : 0.05 + 0.07 * depth);
};

/** Peretele se umple de lumină de jos în sus. */
export const fill = (n: number): Paint => (c, o) => {
  const v = 1 - c.j / c.rows, top = n * 1.06 + sin(c.x * 5 + c.t * 5) * 0.018 * (n > 0 ? 1 : 0);
  if (v < top) { sweep(o, clamp(v * 1.1), 0.62 + 0.3 * sin(c.x * 4 + v * 16 - c.t * 6)); if (top - v < 2 / c.rows) add(o, WHITE, 0.8); }
  else sweep(o, v, 0.07 + 0.06 * noise(c.i * 3 + c.j * 7 + floor(c.t * 4)));
};

/** Unda radioului: zgomot departe de post, curată pe post. */
export const signal = (far: number): Paint => (c, o) => {
  const y = c.y * (c.cols / c.rows), clean = sin(c.x * 8 - c.t * 3) * 0.42 * (1 - far * 0.65) * cos(c.x * 1.2);
  const off = abs(y - clean - (noise(c.i + floor(c.t * 14) * 31) - 0.5) * far * 1.5);
  sweep(o, (c.i + 0.5) / c.cols, exp(-((off / 0.13) ** 2)) * 1.15 + exp(-off * 4) * 0.3);
  if (far > 0) add(o, VIOLET, noise(c.i * 13 + c.j * 57 + floor(c.t * 14)) ** 6 * far * 0.8);
};

/** Valul din spatele cifrelor, mai stins la mijloc. */
const behind: Paint = (c, o) => {
  const f = (c.i + 0.5) / c.cols, wave = 0.5 + 0.5 * sin(c.i * 0.13 + sin(c.j * 0.3 - c.t * 0.7) * 1.3 - c.t * 1.2);
  sweep(o, f, (0.16 + wave * 0.72) * (0.5 + 0.5 * abs(f - 0.5) * 2));
};

/** Un număr pe perete, pentru cronometru, start și rezultat. */
export const bigNumber = (text: string, scale: number, at = 0.5): Paint => {
  const face = digits(text, at, scale);
  return (c, o) => { behind(c, o); face(c, o); };
};

/** Egalizatorul de sub artistul care cântă acum. */
export const loud = (color: string): Paint => {
  const a = rgb(color);
  return (c, o) => {
    const v = 1 - c.j / c.rows, beat = 0.6 + 0.4 * abs(sin(c.t * 3.2));
    const top = (0.22 + 0.62 * abs(sin(c.i * 0.9 + c.t * 2.1) * cos(c.i * 0.37 - c.t * 1.3))) * beat + 0.1 * noise(c.i + floor(c.t * 8) * 13);
    if (v < top) { add(o, a, 0.95); add(o, WHITE, max(0, v - top + 0.22) * 3); }
  };
};

export type Set = { from: number; to: number; lane: number; color: string; mine: boolean };
/** Seara întreagă: două scene, fiecare concert e o undă în culoarea lui. Ce a trecut de ora aleasă e aprins. */
export const evening = (sets: Set[], at: number, now: number): Paint => {
  const list = sets.map((s) => ({ ...s, light: rgb(s.color) }));
  return (c, o) => {
    const f = (c.i + 0.5) / c.cols, lane = c.j < c.rows / 2 ? 0 : 1, half = c.rows / 2;
    const y = abs(c.j + 0.5 - half * (lane + 0.5)) / (half / 2);
    const set = list.find((s) => s.lane === lane && f >= s.from && f < s.to);
    if (set) {
      const on = at >= set.from && at < set.to, edge = min(f - set.from, set.to - f) * 26;
      const wave = (0.36 + 0.5 * noise(c.i * 3.1 + lane * 40) + (on ? 0.14 * sin(c.t * 7 + c.i * 1.4) : 0)) * min(1, 0.35 + edge);
      if (y < wave) { add(o, set.light, on ? 1 : f < at ? 0.5 : 0.62); if (on && f < at) add(o, WHITE, 0.22); }
      else if (set.mine && y > 0.86 && y < 1) add(o, WHITE, 0.9);
    } else if (y < 0.12) add(o, VIOLET, 0.35);
    if (abs(f - now) < 0.5 / c.cols && c.j % 2 === 0) add(o, RED, 1);
    const near = abs(f - at) * c.cols;
    if (near < 0.75) { o[0] = o[1] = o[2] = 0; add(o, WHITE, 1); } else if (near < 5) add(o, WHITE, 0.1 * (1 - near / 5));
  };
};

/** Pupitrul de filtre: câte un egalizator pe secțiune, tăiate pe diagonală. Cel ales cântă, restul abia pâlpâie. */
export const mixer = (colors: string[], active: number): Paint => {
  const lights = colors.map(rgb), n = colors.length;
  return (c, o) => {
    const slant = (c.j / c.rows - 0.5) * -0.035, f = (c.i + 0.5) / c.cols - slant;
    const k = min(n - 1, max(0, floor(f * n))), on = k === active, v = 1 - c.j / c.rows;
    const side = min(f * n - k, k + 1 - f * n) * (c.cols / n);
    if (k > 0 && f * n - k < n / c.cols) { if (c.j % 2 === 0) add(o, WHITE, 0.16); return; }
    const hop = abs(sin(c.i * 1.7 + c.t * (on ? 3.1 : 0.7)) * cos(c.i * 0.6 - c.t * (on ? 1.9 : 0.4)));
    const top = on ? 0.14 + 0.27 * hop : 0.07 + 0.1 * hop;
    if (v < top) { add(o, lights[k], on ? 1 : 0.5); if (on) add(o, WHITE, max(0, v - top + 0.1) * 5); }
    else if (on) add(o, lights[k], (0.34 - 0.22 * v) * min(1, side / 2));
  };
};

/** Bara de jos: un șir de LED-uri sus și un reflector peste secțiunea în care ești. */
export const dock = (colors: string[], active: number): Paint => {
  const n = colors.length, l = rgb(colors[active]);
  return (c, o) => {
    const f = ((c.i + 0.5) / c.cols) * n - active, k = c.j / c.rows, off = abs(f - 0.5);
    if (c.j === 0) return off < 0.42 ? (add(o, l, 1), add(o, WHITE, 0.35)) : add(o, WHITE, 0.15);
    const cone = 0.3 + k * 0.28;
    if (off < cone) add(o, l, (1 - k) ** 1.4 * 0.75 * (1 - (off / cone) ** 3));
  };
};

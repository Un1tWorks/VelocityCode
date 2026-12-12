import { add, type Light, type Paint, rgb, VIOLET, WHITE } from "../app/led";

const { abs, floor, hypot, max, min, sin } = Math;

/* Semnele se deosebesc și prin formă, nu doar prin culoare. */
const shapes = {
  redeemed: ["..........##", ".........###", "........###.", ".......###..", "##....###...", "###..###....", ".######.....", "..####......", "...##......."],
  already_redeemed: ["##.....##", "###...###", ".###.###.", "..#####..", "...###...", "..#####..", ".###.###.", "###...###", "##.....##"],
  expired: ["#########", ".#.....#.", ".#.....#.", "..#.#.#..", "...#.#...", "....#....", "...#.#...", "..#.#.#..", ".#.###.#.", ".#######.", "#########"],
  invalid: [".#####.", "##...##", "##...##", "....##.", "...##..", "...##..", ".......", "...##..", "...##.."],
};
export type Sign = keyof typeof shapes;

/** Semnul mare al rezultatului, cu unde care pleacă din el. Culoarea o dă CSS-ul. */
export const sign = (kind: Sign): Paint => {
  const rows = shapes[kind], w = rows[0].length, h = rows.length;
  return (c, o) => {
    const s = max(1, floor(min(c.cols / (w + 4), c.rows / (h + 3))));
    const x = floor((c.i - floor((c.cols - w * s) / 2)) / s), y = floor((c.j - floor((c.rows - h * s) / 2)) / s);
    if (rows[y]?.[x] === "#") return add(o, WHITE, 1);
    const far = hypot(c.x, c.y);
    const near = rows.some((r, b) => abs(b - y) <= 0.5 && [...r].some((v, a) => v === "#" && abs(a - x) <= 1));
    if (!near) add(o, WHITE, max(0, sin(far * 11 - c.t * 4.5)) ** 2 * 0.34 * min(1, far));
  };
};

/** Cât se deschide camera: o linie de lumină caută codul. */
export const searching: Paint = (c, o) => {
  const line = sin(c.t * 1.3) * 0.62, d = c.y - line;
  add(o, VIOLET, 0.1 + 0.08 * sin(c.i * 0.5 + c.t) * sin(c.j * 0.4 - c.t * 0.8));
  if (abs(c.x) < 0.62) { add(o, VIOLET, max(0, 1 - abs(d) * 4) * 0.7); if (abs(d) < 1 / c.cols) add(o, WHITE, 1); }
};

const CORAL: Light = rgb("#ff5a45");
/** Un rând de becuri: caracterele PIN-ului la stand, întrebările la quiz. */
export const bulbs = (written: number, wrong = false, least = 6): Paint => {
  const n = min(10, max(least, written));
  return (c, o) => {
    const f = ((c.i + 0.5) / c.cols) * (n + 1) - 0.5, k = floor(f), on = k >= 0 && k < min(n, written);
    const size = c.cols / (n + 1), dx = (f - k - 0.5) * size, dy = c.j + 0.5 - c.rows / 2, r = size * 0.34, d = max(abs(dx), abs(dy));
    const color = wrong ? CORAL : WHITE;
    if (k >= 0 && k < n && d < r) { add(o, color, on || wrong ? 1 : 0.16); return; }
    if (on || wrong) add(o, wrong ? CORAL : VIOLET, max(0, 1 - hypot(dx, dy) / (size * 1.15)) * 0.8);
  };
};

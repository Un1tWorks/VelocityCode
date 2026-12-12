import { add, type Light, type Paint, PINK, RED, rgb, VIOLET, WHITE } from "../app/led";

const { abs, floor, max, sin } = Math;
const FONT = '800 20px "Unbounded"';

/** Numele sponsorului trece pe perete, ca pe ecranul de la scenă. Merge cu orice nume, fără nicio imagine de descărcat. */
export function ticker(text: string, color?: string): Paint {
  const own = color && rgb(color);
  let grid = new Uint8Array(0), w = 0, h = 0, rows = 0, ready = false;
  const write = (wall: number) => {
    const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!g) return;
    rows = wall;
    h = max(8, floor(wall * 0.6));
    const font = `800 ${floor(h * 0.98)}px "Unbounded", system-ui, sans-serif`;
    g.font = font;
    w = Math.ceil(g.measureText(text).width) + floor(h * 1.1);
    g.canvas.width = w; g.canvas.height = h;
    g.font = font;
    g.textBaseline = "middle";
    g.fillText(text, 0, h * 0.54);
    const px = g.getImageData(0, 0, w, h).data;
    grid = Uint8Array.from({ length: w * h }, (_, i) => (px[i * 4 + 3] > 120 ? 1 : 0));
  };
  void document.fonts?.load(FONT, text).then(() => { ready = true; }).catch(() => {});
  return (c, o: Light) => {
    if (c.i === 0 && c.j === 0 && (rows !== c.rows || ready)) { ready = false; write(c.rows); }
    const f = (c.i + 0.5) / c.cols, v = (c.j + 0.5) / c.rows;
    const wave = 0.5 + 0.5 * sin(c.i * 0.16 + sin(c.j * 0.26 - c.t * 0.8) * 1.6 - c.t * 1.3), k = (0.1 + wave * 0.42) * (0.35 + 1.3 * abs(v - 0.5));
    if (own) add(o, own, 1.5 * k);
    else { add(o, VIOLET, (1 - f) * k); add(o, RED, f * k); add(o, PINK, f * (1 - f) * 1.4 * k); }
    const y = c.j - floor((c.rows - h) / 2);
    if (y < 0 || y >= h || !w) return;
    const x = (c.i - 3 + floor(max(0, c.t - 4) * 13)) % w;
    if (x >= 0 && grid[y * w + x]) { o[0] = o[1] = o[2] = 0; add(o, WHITE, 1); }
  };
}

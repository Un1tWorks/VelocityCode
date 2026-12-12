import { add, type Cell, type Light, noise, type Paint, rgb, WHITE } from "./led";

// Desene din LED-uri. Litere: w alb, a culoarea standului, d aceeași culoare mai stinsă,
// r roșu, y galben, o portocaliu, g verde, p roz, n maro, k stins.

const sprites = {
  doza: ["..wwwww..", ".wkkkkkw.", ".aaaaaaa.", ".aaaawaa.", ".aaawwaa.", ".aawwaaa.", ".awwwwwa.", ".aaawwaa.", ".aawwaaa.", ".aawaaaa.", ".aaaaaaa.", "..ddddd.."],
  doze: [".wwww........", "wkkkkw.wwww..", "aaaaaawkkkkw.", "aawaaapppppp.", "awwaaappwppp.", "awwwaapwwppp.", "aawwaapwwwpp.", "aawaaappwwpp.", "aaaaaappwppp.", "aaaaaapppppp.", ".dddd.pppppp.", ".......pppp.."],
  ochelari: [".............", "a...........a", "a...........a", "aaaaaa.aaaaaa", "awwwwaaawwwwa", "awppwa.awppwa", "awppwa.awppwa", "awwwwa.awwwwa", ".aaaa...aaaa.", "............."],
  evantai: [".....www.....", "...wwaaaww...", "..waadaadaw..", ".waadaaadaaw.", "waadaadaadaaw", "wadaadadaadaw", ".wdaadadaadw.", "..wadadadaw..", "...wdadadw...", "....wdadw....", ".....wnw.....", "......n......"],
  sapca: ["....aaaaa....", "..aaaaaaaaa..", ".aaaawwwaaaa.", ".aaawaaawaaa.", "aaaaawwwaaaaa", "aaaaaaaaaaaaa", "ddddddddddddd", ".wwwwwwwwwwwww", "...wwwwwwwwwww"],
  prosop: ["aaaaaaaaaaa", "aaaaaaaaaaa", "wwwwwwwwwww", "aaaaaaaaaaa", "aaayyyyyaaa", "aayyyyyyyaa", "aaayyyyyaaa", "aaaaaaaaaaa", "wwwwwwwwwww", "aaaaaaaaaaa", "aaaaaaaaaaa", "d.d.d.d.d.d"],
  cartofi: ["..y...y...y..", "..y.y.y.y.y..", ".yy.y.y.y.yy.", ".yy.yyyyy.yy.", ".yyyyyyyyyyy.", "rrryyyyyyyrrr", "rrrrrrrrrrrrr", ".rrrrwwwrrrr.", ".rrrrwwwrrrr.", "..rrrrrrrrr..", "..rrrrrrrrr..", "...rrrrrrr..."],
  sandvis: ["...ooooooo...", ".oowooowoooo.", "ooooowooooowo", "ooooooooooooo", "ggggggggggggg", "yyyryyyyryyyy", "rrrrrrrrrrrrr", "nnnnnnnnnnnnn", "ooooooooooooo", ".ooooooooooo."],
  meniu: ["..........y.y.y.", "..ooooo..yyyyyy.", ".oowooooo.yyyyy.", "oooooowoo.rrrrr.", "gggggggggrrwwwrr", "rrrrrrrrrrrrrrrr", "nnnnnnnnn.rrrrr.", "ooooooooo.rrrrr.", ".ooooooo..rrrrr."],
  inghetata: ["...aaaa...", "..aaaaaa..", ".aawaaaaa.", ".awaaaaaa.", ".awaaaaaa.", ".aaaaaaaa.", ".pppppppp.", ".pppppppp.", ".pppppppp.", "....nn....", "....nn....", "....nn...."],
  limonada: [".......ww..", "......w....", ".....w..gg.", "wwwwwwwgggw", "w....w.gg.w", "wyyyyyyyyyw", "wyyyywyyyyw", ".wyywwwyyw.", ".wyyywyyyw.", ".wyyyyyyyw.", "..wyyyyyw..", "..wwwwwww.."],
  pahar: [".......ww..", "......w....", ".....w.....", "wwwwwwwwwww", "wnnwnnnwnnw", "waaaaaaaaaw", "waawwaaaaaw", ".waaawwaaw.", ".waaaaawaw.", ".wnnnnnnnw.", "..wnnnnnw..", "..wwwwwww.."],
  lanterna: ["...wwwww...", "..w.....w..", "..aaaaaaa..", ".aaaaaaaaa.", ".w..yyy..w.", ".w.yyyyy.w.", ".wyywwwyyw.", ".wyywwwyyw.", ".w.yyyyy.w.", ".w..yyy..w.", ".aaaaaaaaa.", "..ddddddd.."],
  incarcare: ["......aaa..", ".....aaa...", "....aaa....", "...aaa.....", "..aaaaaaa..", ".aaaaaaaa..", ".....aaa...", "....aaa....", "...aaa.....", "...aa......", "..aa.......", "..a........"],
  baterie: ["....www....", ".wwwwwwwww.", ".w.......w.", ".w.......w.", ".w.ggggg.w.", ".w.ggggg.w.", ".w.......w.", ".w.ggggg.w.", ".w.ggggg.w.", ".w.ggggg.w.", ".w.......w.", ".wwwwwwwww."],
  cablu: [".www.........", ".www.........", "aaaaa........", "aaaaa...aaa..", ".aaa...a...a.", "..a...a.....a", "..a...a.....a", "..a...a.....a", "...a.a....aaa", "....a....aaaaa", ".........aaaaa", "..........www."],
  stelute: ["....a.....w..", "....a.....w..", "...aaa..wwwww", "aaaaaaaaa.w..", ".aaawaaa..w..", "..awwwa......", "..aaaaa...y..", ".aaa.aaa.yyy.", ".a.....a..y..", "..y..........", ".yyy....p....", "..y....ppp..."],
  tatuaj: ["..aaa...aaa..", ".aaaaa.aaaaa.", "aawwaaaaaaaaa", "aawaaaaaaaaaa", "wwwwwwwwwwwww", "waaaaaaaaaaaw", "wwwwwwwwwwwww", "..aaaaaaaaa..", "...aaaaaaa...", "....aaaaa....", ".....aaa.....", "......a......"],
  coroana: ["w.....w.....w", "a.....a.....a", "a....aaa....a", "aa...aaa...aa", "aaa.aaaaa.aaa", "aaaaaaaaaaaaa", "aayaaapaaayaa", "aayaaapaaayaa", "aaaaaaaaaaaaa", "wwwwwwwwwwwww"],
} satisfies Record<string, string[]>;
export type Art = keyof typeof sprites;

// Jumătatea stângă a feței, cu ultima coloană pe mijloc. e ochi, f blana deschisă, n botul.
const faces: Record<string, string[]> = {
  Fox: ["a.......", "aa......", "ada.....", "addaaaaa", "aaaaaaaa", "aaaaaaaa", "aaaeeaaa", ".aaeeaaa", ".ffaaaaa", ".ffffaaa", "..ffffff", "...fffnn", "....ffnn", "......ff"],
  Panda: [".aaa....", "aaaaa...", "aaaaffff", ".aafffff", ".fffffff", "fffaaaff", "ffaaeeaf", "ffaaeeaf", "ffaaaaff", "fffaafff", ".ffffffn", ".fffffnn", "..ffffff", "....ffff"],
  Wolf: [".a......", ".aa.....", ".ada....", ".addaaaa", "aaaaaaad", "aaaaaadd", "aaaeeaad", "aaaeeaaa", "aafaaaaa", ".affaaaa", "..ffffaa", "...fffnn", "....ffnn", ".....fff"],
  Owl: ["aa......", "aaaa....", ".aaaaaaa", ".aaffffa", ".affffff", "affeefff", "afeeeeff", "afeeeefo", "affeefoo", ".afffaoo", ".aaaaaao", ".adadada", "..adadad", "....adad"],
  Otter: ["........", "........", ".aa.aaaa", "adaaaaaa", "adaaaaaa", ".aaaaaaa", ".aaeeaaa", ".aaeeaaa", ".aaaaaaa", ".afffffn", "dfffffnn", ".fffffff", "ddffffff", "...ffffa"],
  Lynx: ["k.......", "ka......", ".aa.....", ".adaaaaa", ".aaaaaad", "aadaaaad", "aaaeeaaa", "aaaeeaaa", "adaaaaaa", "fdffffaa", "ff.fffff", "f...ffnn", ".....fff", "......ff"],
};

const inks: Record<string, Light> = {
  w: WHITE, f: rgb("#f3e9ff"), r: rgb("#ff4634"), y: rgb("#ffd23f"), o: rgb("#ff9a3c"), g: rgb("#57d98f"), p: rgb("#ff5cc0"), n: rgb("#a8633a"), k: rgb("#57506b"),
};

const { sin, abs, exp, floor, max } = Math;

/** Lumina din spate, în culoarea dată: două reflectoare care se leagănă de sus. */
const beams = (c: Cell, o: Light, a: Light, k: number) => {
  const v = c.j / c.rows;
  for (let n = 0; n < 4; n++) {
    const x = (n - 1.5) * 0.62 + sin(c.t * 0.5 + n * 1.9) * 0.42 * v;
    add(o, n % 2 ? WHITE : a, exp(-(((c.x - x) / (0.07 + v * 0.13)) ** 2)) * (1 - v * 0.45) * (n % 2 ? 0.2 : 0.75) * k);
  }
  add(o, a, 0.07 + 0.05 * noise(c.i * 3 + c.j * 11));
};

function stamp(rows: string[], scale: number, at: number, ink: (ch: string, c: Cell, y: number) => Light | null, back: (c: Cell, o: Light) => void): Paint {
  const w = Math.max(...rows.map((r) => r.length)) * scale, h = rows.length * scale;
  return (c, o) => {
    back(c, o);
    const x = c.i - floor((c.cols - w) / 2), y = c.j - floor(c.rows * at - h / 2);
    if (x < -2 || y < -2 || x > w + 1 || y > h + 1) return;
    const ch = rows[floor(y / scale)]?.[floor(x / scale)] ?? ".";
    const color = ch === "." ? null : ink(ch, c, floor(y / scale));
    // În jurul desenului peretele se stinge puțin, ca să se vadă forma.
    const k = color ? 0 : 0.45;
    o[0] *= k; o[1] *= k; o[2] *= k;
    if (color) add(o, color, 1);
  };
}

const soft = (c: Light, k: number): Light => [c[0] * k, c[1] * k, c[2] * k];

/** Un premiu de la stand. */
export function prize(art: Art, color: string, scale = 1, at = 0.5): Paint {
  const a = rgb(color), dark = soft(a, 0.5);
  return stamp(sprites[art], scale, at, (ch) => (ch === "a" ? a : ch === "d" ? dark : inks[ch]), (c, o) => {
    const r = Math.hypot(c.x, (c.j + 0.5) / c.rows * 2 - 1);
    add(o, a, max(0, 0.42 - r * 0.28) * (0.75 + 0.25 * sin(c.i * 0.7 + c.j * 0.9 + c.t * 1.6)));
  });
}

type Side = { art: Art; color: string; can?: string };

/** Lumina standului fără desen, pentru premiile care au poză. */
export function glow(color: string): Paint {
  const a = rgb(color);
  return (c, o) => {
    const v = (c.j + 0.5) / c.rows * 2 - 1, r = Math.hypot(c.x, v);
    add(o, a, max(0, 0.85 - r * 0.5) * (0.7 + 0.3 * sin(Math.atan2(v, c.x) * 9 + c.t * 1.2)));
  };
}

/** Bătălia brandurilor: fiecare are jumătatea lui, iar granița se mută după scor. Cel ales saltă pe ritm. */
export function versus(left: Side, right: Side, split: number, mine?: "left" | "right"): Paint {
  const sides = ([[left, "left"], [right, "right"]] as const).map(([p, side], n) => {
    const rows = sprites[p.art] as string[], a = rgb(p.color);
    return { rows, w: Math.max(...rows.map((r) => r.length)) * 2, h: rows.length * 2, a, dark: soft(a, 0.5), mid: n ? 0.75 : 0.25, hop: side === mine, photo: !!p.can };
  });
  return (c, o) => {
    const f = (c.i + 0.5) / c.cols, v = c.j / c.rows, edge = split + sin(v * 8 + c.t * 1.8) * 0.014;
    const s = sides[f < edge ? 0 : 1], near = exp(-abs(f - edge) * 11);
    add(o, s.a, 0.13 + 0.14 * sin(f * 18 * (f < edge ? -1 : 1) + c.t * 2.4 + v * 4) ** 2 + near * 0.7);
    if (abs(f - edge) < 0.8 / c.cols) add(o, WHITE, 1);
    for (const p of sides) {
      if (p.photo) continue;
      const lift = p.hop && c.t % 0.9 < 0.45 ? 2 : 0;
      const x = c.i - floor(c.cols * p.mid - p.w / 2), y = c.j - floor((c.rows - p.h) / 2) + lift;
      if (x < -2 || y < -2 || x > p.w + 1 || y > p.h + 1) continue;
      const ch = p.rows[floor(y / 2)]?.[floor(x / 2)] ?? ".", on = ch !== ".", k = on ? 0 : 0.4;
      o[0] *= k; o[1] *= k; o[2] *= k;
      if (on) add(o, ch === "a" ? p.a : ch === "d" ? p.dark : inks[ch], 1);
    }
  };
}

/** Masca fanului: animalul din numele lui de jucător. Clipește și se mișcă pe ritm. */
export function mask(label: string, color: string, scale = 2, at = 0.5): Paint {
  const half = faces[label.split(" ")[1]] ?? faces.Fox;
  const rows = half.map((r) => r + [...r.slice(0, -1)].reverse().join(""));
  const a = rgb(color), dark = soft(a, 0.42), shut: Light = soft(a, 0.3), nose: Light = rgb("#2a1c3d");
  const face = (lift: number) => stamp(rows, scale, at + lift, (ch, c) => {
    if (ch === "e") return c.t % 4.3 < 0.14 ? shut : [0.06, 0.03, 0.12];
    if (ch === "a") return soft(a, 0.82 + 0.18 * sin(c.j * 0.8 - c.t * 3));
    return ch === "d" ? dark : ch === "n" ? nose : inks[ch];
  }, (c, o) => beams(c, o, a, 1));
  const low = face(0), high = face(-0.018);
  return (c, o) => (c.t % 1 < 0.5 ? low : high)(c, o);
}

/** Cât de aproape ești de scenă. Publicul e în stânga, scena în dreapta, tu ești punctul alb. */
export const toStage = (n: number, color: string): Paint => {
  const a = rgb(color), red = rgb("#ff4634"), violet = rgb("#684eff");
  return (c, o) => {
    const f = (c.i + 0.5) / c.cols, edge = 0.86, me = 0.03 + n * (edge - 0.08);
    if (f > edge) { add(o, violet, 0.55 + 0.45 * sin(c.j * 1.1 + c.t * 3)); add(o, red, (f - edge) * 4); return; }
    const jump = abs(sin(c.t * 3 + c.i * 1.7)) > 0.5 ? 1 : 0, head = (c.j + jump + c.i) % 3 !== 0 && noise(c.i * 5 + c.j * 17) > 0.22;
    if (head) add(o, f < me ? a : violet, f < me ? 0.8 : 0.42);
    if (abs(f - me) < 1.6 / c.cols) { o[0] = o[1] = o[2] = 0; add(o, WHITE, 0.8 + 0.2 * sin(c.t * 6)); }
  };
};

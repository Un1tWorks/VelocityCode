import Image, { type StaticImageData } from "next/image";
import type { Artist, CanId } from "../api";
import deltaSun from "./photos/delta-sun.webp";
import irisVale from "./photos/iris-vale.webp";
import monster from "./photos/monster.webp";
import nightOrchard from "./photos/night-orchard.webp";
import novaKane from "./photos/nova-kane.webp";
import crowd from "./photos/public.webp";
import phone from "./photos/telefon.webp";
import redBull from "./photos/red-bull.webp";
import trioAsfalt from "./photos/trio-asfalt.webp";
import veraHalo from "./photos/vera-halo.webp";
import { tr } from "../i18n";

// Poze Unsplash (licență gratuită), alese ca siluete: artiștii demo sunt fictivi. Sursele sunt în photos/SURSE.md.
const photos: Record<string, { src: StaticImageData; at: string }> = {
  "delta-sun": { src: deltaSun, at: "46% 48%" },
  "iris-vale": { src: irisVale, at: "50% 38%" },
  "night-orchard": { src: nightOrchard, at: "50% 42%" },
  "nova-kane": { src: novaKane, at: "50% 18%" },
  "trio-asfalt": { src: trioAsfalt, at: "50% 62%" },
  "vera-halo": { src: veraHalo, at: "50% 42%" },
  public: { src: crowd, at: "50% 70%" },
  telefon: { src: phone, at: "52% 50%" },
};

/** Umple părintele, care trebuie să fie poziționat. */
export function Photo({ id, sizes = "30rem", eager = false }: { id: string; sizes?: string; eager?: boolean }) {
  const p = photos[id];
  return <Image src={p.src} alt="" fill sizes={sizes} placeholder="blur" loading={eager ? "eager" : "lazy"} style={{ objectFit: "cover", objectPosition: p.at }} />;
}

const cans: Record<CanId, StaticImageData> = { "red-bull": redBull, monster };
/** Doză decupată din poză. Înălțimea o dă părintele. */
export const Can = ({ id, sizes = "10rem" }: { id: CanId; sizes?: string }) => <Image src={cans[id]} alt="" sizes={sizes} />;

/** Sub orice ecran cu branduri: spune clar că nu sunt parteneri și cui îi aparțin pozele. */
export const BrandNote = ({ children }: { children?: React.ReactNode }) => (
  <p className="demo-note">
    {children}{tr(" Brandurile sunt exemple pentru demo, nu parteneri. Poze decupate:", " The brands are demo examples, not partners. Cropped photos:")}{" "}
    <a href="https://commons.wikimedia.org/wiki/File:Redbull_Dose.jpg" target="_blank" rel="noreferrer">{tr("Red Bull de DYVER", "Red Bull by DYVER")}</a>,{" "}
    <a href="https://commons.wikimedia.org/wiki/File:Can_of_Monster_Energy_drink_sold_in_China_(0.33_l),_on_white_background.jpg" target="_blank" rel="noreferrer">{tr("Monster de Bxxiaolin și Pittigrilli", "Monster by Bxxiaolin and Pittigrilli")}</a>,{" "}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ro" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
  </p>
);

export const inLight = (x: Artist) => ({ "--a": x.a, "--b": x.b }) as React.CSSProperties;

const icons = {
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4Z",
  plan: "M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6",
  play: "M13 2 5 14h6l-1 8 9-13h-6Z",
  heart: "M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20Z",
  back: "M14.500 5 8 12l6.500 7",
  plus: "M12 5v14M5 12h14",
  check: "m5 12.500 4.500 4.500L19 7.500",
  sound: "M4 9v6h4l5 4V5L8 9ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11",
  mute: "M4 9v6h4l5 4V5L8 9ZM17 9.500l5 5M22 9.500l-5 5",
  gallery: "M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4",
  send: "M12 16V4M7 9l5-5 5 5M5 14v6h14v-6",
};
export type IconName = keyof typeof icons;
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;

/** Iconițele barei de jos, din pixeli, ca sprite-urile de pe peretele LED. */
const pixels = {
  home: [".....#.....", "....###....", "...#####...", "..#######..", ".#########.", "###########", ".#########.", ".###...###.", ".###...###.", ".###...###.", ".###...###."],
  plan: ["..#.....#..", "..#.....#..", "###########", "###########", "#.........#", "#.##...##.#", "#.##...##.#", "#.........#", "#.##...##.#", "#.........#", "###########"],
  play: [".....####..", "....####...", "...####....", "..####.....", ".#########.", "..########.", "....####...", "...####....", "..####.....", "..##.......", ".#........."],
  gift: ["..##...##..", ".#..#.#..#.", "..##.#.##..", "#####.#####", "#####.#####", "...........", ".####.####.", ".####.####.", ".####.####.", ".####.####.", ".####.####."],
  me: ["##.......##", "###.....###", "###########", "###########", "#...###...#", "#...###...#", "###########", ".#########.", "..###.###..", "...#####...", "....###...."],
};
export type PixelName = keyof typeof pixels;
export const Pixels = ({ name }: { name: PixelName }) => (
  <svg className="pixels" viewBox="0 0 11 11" aria-hidden="true">
    <path d={pixels[name].flatMap((row, y) => [...row].map((on, x) => (on === "#" ? `M${x + 0.07} ${y + 0.07}h.86v.86h-.86z` : ""))).join("")} />
  </svg>
);

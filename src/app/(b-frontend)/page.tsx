import type { Metadata, Viewport } from "next";
import { Landing } from "./_components/site/landing";

export const metadata: Metadata = {
  title: "BOP-IT!",
  description: "Scanezi brățara, joci la standurile sponsorilor și îți iei premiul.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b0912", viewportFit: "cover" };

export default function Home() {
  return <Landing />;
}

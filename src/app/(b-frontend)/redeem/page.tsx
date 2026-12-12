import type { Metadata, Viewport } from "next";
import { Booth } from "../_components/booth/booth";

export const metadata: Metadata = {
  title: "Validare la stand, BOP-IT!",
  description: "Scanează codul premiului și vezi dacă îl poți da.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0b0912", viewportFit: "cover" };

export default function Page() {
  return <Booth />;
}

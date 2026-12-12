import type { Metadata, Viewport } from "next";
import { FanApp } from "../_components/app/fan-app";

export const metadata: Metadata = {
  title: "Aplicația BOP-IT!",
  description: "Scanează brățara și vezi festivalul tău.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b0912", viewportFit: "cover" };

export default function Page() {
  return <FanApp />;
}

import type { Metadata, Viewport } from "next";
import { Organizer } from "../_components/organizer/organizer";

export const metadata: Metadata = {
  title: "Campanie nouă, BOP-IT!",
  description: "Descrie campania într-o frază, verifică întrebările și pornește jocul de la stand.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#4a3bb0", viewportFit: "cover" };

export default function Page() {
  return <Organizer />;
}

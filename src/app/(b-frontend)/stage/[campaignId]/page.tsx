import type { Metadata, Viewport } from "next";
import { Stage } from "../../_components/stage/stage";

export const metadata: Metadata = {
  title: "Ecranul de scenă, BOP-IT!",
  description: "Codul de intrare în joc și clasamentul, pentru ecranul mare.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0b0912" };

export default async function Page({ params }: PageProps<"/stage/[campaignId]">) {
  const { campaignId } = await params;
  return <Stage key={campaignId} id={campaignId} />;
}

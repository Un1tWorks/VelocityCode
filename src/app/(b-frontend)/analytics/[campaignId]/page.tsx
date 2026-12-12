import type { Metadata, Viewport } from "next";
import { Analytics } from "../../_components/analytics/analytics";

export const metadata: Metadata = {
  title: "Cifrele campaniei, BOP-IT!",
  description: "Câți au deschis jocul, câți au jucat și câți și-au ridicat premiul de la stand.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0b0912" };

export default async function Page({ params }: PageProps<"/analytics/[campaignId]">) {
  const { campaignId } = await params;
  return <Analytics key={campaignId} id={campaignId} />;
}

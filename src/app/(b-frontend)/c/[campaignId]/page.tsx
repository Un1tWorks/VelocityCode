import type { Metadata, Viewport } from "next";
import { Quiz } from "../../_components/quiz/quiz";

export const metadata: Metadata = {
  title: "Joacă și ia premiul, BOP-IT!",
  description: "Răspunde la întrebări și ridică premiul de la stand.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0b0912", viewportFit: "cover" };

export default async function Page({ params }: PageProps<"/c/[campaignId]">) {
  const { campaignId } = await params;
  return <Quiz key={campaignId} id={campaignId} />;
}

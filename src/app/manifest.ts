import type { MetadataRoute } from "next";

// Manifest only. No service worker: offline safety comes from the
// two-request fan flow + localStorage (see root CLAUDE.md, section 9).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BOP-IT!",
    short_name: "BOP-IT!",
    description: "Scanează brățara și vezi festivalul tău.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    lang: "ro",
    display: "standalone",
    background_color: "#0b0912",
    theme_color: "#0b0912",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

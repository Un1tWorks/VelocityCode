import type { MetadataRoute } from "next";

// Manifest only. No service worker: offline safety comes from the
// two-request fan flow + localStorage (see root CLAUDE.md, section 9).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "STAGEPLAY",
    short_name: "STAGEPLAY",
    description: "Sponsor quiz, live leaderboard and booth rewards for festivals.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}

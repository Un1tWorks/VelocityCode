import type { NextConfig } from "next";

// cacheComponents is left off on purpose: every STAGEPLAY route is dynamic
// (polling, idempotent join/submit), and Cache Components would force
// <Suspense> around every `params` read in B's pages.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

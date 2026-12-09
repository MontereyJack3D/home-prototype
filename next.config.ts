import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The idle "N" badge sits on the bottom nav at phone width. Errors still show.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Pin the root so a lockfile in a parent folder is not picked up.
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

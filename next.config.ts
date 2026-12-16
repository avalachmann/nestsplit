import type { NextConfig } from "next";

// NestSplit's pages are personal to the signed-in user, so they render fresh on
// each request. Cache Components (prerendered static shells) are left off.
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

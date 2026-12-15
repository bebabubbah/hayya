import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // old organiser routes from before the event-first redesign
  async redirects() {
    return [
      { source: "/organise/dashboard", destination: "/organise/events", permanent: false },
      { source: "/organise/plan/:id", destination: "/organise/events/:id?tab=plan", permanent: false },
    ];
  },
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

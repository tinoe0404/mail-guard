import type { NextConfig } from "next";

// The mock API must never ship in a production build.
if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PUBLIC_API_MOCKING === "enabled"
) {
  throw new Error(
    "NEXT_PUBLIC_API_MOCKING=enabled is not allowed in a production build. Unset it and point the dashboard at the real API.",
  );
}

const nextConfig: NextConfig = {
  turbopack: {
    // msw/browser has a "node": null export, which breaks the server pass of the build.
    // Only the browser build may load it; the server pass gets an empty stub.
    resolveAlias: {
      "msw/browser": { browser: "msw/browser", default: "./mocks/empty.ts" },
      // In production builds the mock entry point is replaced, so no mock code is bundled.
      ...(process.env.NODE_ENV === "production"
        ? {
            "@/mocks/start": "./mocks/start.production.ts",
            "@/mocks/DemoLoginHint": "./mocks/DemoLoginHint.production.tsx",
          }
        : {}),
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

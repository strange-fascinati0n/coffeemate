// Next.js config: security headers and build settings.
import type { NextConfig } from "next";

// Dev only: same-origin framing so screens can be checked at phone width in a frame.
const isDev = process.env.NODE_ENV === "development";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  {
    key: "Content-Security-Policy",
    value: isDev ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
  },
  { key: "X-Frame-Options", value: isDev ? "SAMEORIGIN" : "DENY" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  logging: false,
  experimental: { mcpServer: false },
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

import os from "node:os";
import type { NextConfig } from "next";

// Extra origins allowed to load Next.js dev resources (HMR, chunk hot updates)
// from other devices on the LAN. Override/extend via the NEXT_ALLOWED_DEV_ORIGINS
// env var (comma-separated) if the router hands the phone a different IP.
const extraDevOrigins = (process.env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Collect the machine's own LAN IPv4 addresses so a phone/tablet on the same
// network can load dev resources no matter which IP the DHCP handed this host
// (routers frequently reassign IPs, which previously broke mobile testing).
const localDevOrigins = Object.values(os.networkInterfaces())
  .flat()
  .filter((iface): iface is os.NetworkInterfaceInfo =>
    !!iface && !iface.internal && iface.family === "IPv4"
  )
  .map((iface) => iface.address);

const nextConfig: NextConfig = {
  // Anchor Turbopack to this project root. Without this it can misdetect a
  // parent workspace, warn that it ignored package-lock.json, and recompile
  // modules it shouldn't — adding seconds to cold dev requests.
  turbopack: {
    root: __dirname,
  },
  allowedDevOrigins: [
    ...new Set(["localhost", "127.0.0.1", ...localDevOrigins, ...extraDevOrigins]),
  ],
  // Baseline security headers for every route (deployed on HTTPS). A strict
  // CSP is deliberately omitted here — Next.js injects inline styles/scrips at
  // runtime and a hand-written CSP risks breaking it; revisit for hard-mode.
  async headers() {
    return [
      ...["/admin/:path*", "/login", "/checkout"].map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
  images: {
    // Image optimization enabled (AVIF/WebP + responsive resizes) for every
    // next/image on the storefront. StoreImage uses a native <img> and is
    // therefore untouched by this flag — it handles iOS lazy-load quirks itself.
    unoptimized: false,
    // Allow public Supabase Storage URLs used by storefront product images.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "wijutuhhvmeorapytusg.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;

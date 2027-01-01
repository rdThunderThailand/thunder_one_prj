import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This machine has a `pnpm-lock.yaml` one directory up (`/Users/nie/`) plus
  // this project's own `pnpm-workspace.yaml`, so Turbopack's root inference
  // picks the wrong (outer) directory and warns on every dev-server start.
  // Concretely broke: `public/` files added after the very first compile
  // (e.g. a new template under `public/templates/`) 307-redirected to
  // /login — the (dashboard) layout's own catch-all auth check, not a static
  // file 404 — instead of being served, since Turbopack was resolving
  // `public/` against the wrong root. Pinning the root to this project
  // directory (Next's own suggested fix) resolves both the warning and that
  // bug.
  turbopack: {
    root: path.join(__dirname),
  },
  // Inlined at build time into server, proxy and client code (src/config/env.ts). Only a Vercel
  // Production build hides Asset Workspace; preview, the Staging custom environment and local keep it.
  env: {
    ASSET_WORKSPACE_MVP: (process.env.VERCEL_TARGET_ENV ?? process.env.VERCEL_ENV) === "production" ? "0" : "1",
  },
  // Only CI sets this: its tsc job checks the same files in parallel. Vercel and local builds still type-check.
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPECHECK === "1" },
  experimental: {
    // Turbopack's dev filesystem cache is on by default since Next 16.1 and
    // has no size cap or eviction, so `.next/dev/cache` grows unbounded over
    // a long dev session and eventually OOMs the node process. Disable it.
    turbopackFileSystemCacheForDev: false,
  },
  // Redirect-only index routes, resolved here before any rendering. As
  // page.tsx redirects they first ran the whole (dashboard) layout — three
  // sequential Core calls in getSession() — only to throw the render away,
  // roughly doubling time-to-first-byte for every tile/sidebar link to them.
  // The page.tsx files stay as a fallback.
  async redirects() {
    return [
      { source: "/asset-intelligence", destination: "/asset-intelligence/assets", permanent: false },
      { source: "/thunder-care", destination: "/thunder-care/work-orders", permanent: false },
      { source: "/media-workspace/compositions", destination: "/media-workspace/layouts", permanent: false },
      { source: "/media-workspace/compositions/create", destination: "/media-workspace/layouts/create", permanent: false },
      // ADR 0145: the Player update page has tabs instead of four pages. `?release=` on the old group page passes through.
      { source: "/media-workspace/player-releases/all-devices", destination: "/media-workspace/player-releases", permanent: false },
      { source: "/media-workspace/player-releases/pilot", destination: "/media-workspace/player-releases?tab=auto", permanent: false },
      { source: "/media-workspace/player-releases/rollout", destination: "/media-workspace/player-releases?tab=auto", permanent: false },
      // ADR 0081: the old Publication routes. Order matters — `manage` before the catch-all.
      { source: "/media-workspace/publications/manage", destination: "/media-workspace/program", permanent: true },
      { source: "/media-workspace/publications", destination: "/media-workspace/now-next", permanent: true },
      { source: "/media-workspace/publications/:path*", destination: "/media-workspace/program/:path*", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/sign/**",
        // no `search`: signed URLs carry a rotating token/expiry query string,
        // so an exact-match pattern would break on every request.
      },
      // YouTube live covers (ADR 0020), derived from the embed URL in src/lib/youtube.ts.
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
  },
  allowedDevOrigins: ["192.168.1.36"],
};

export default nextConfig;

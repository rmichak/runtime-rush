import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/** Pyodide, the Python that runs players' code, is served from here. */
const PYODIDE_HOST = "https://cdn.jsdelivr.net";

const policy = (rules: string[]) => rules.join("; ");

/**
 * The pages. Next.js and the theme put small inline scripts and styles in every
 * page, so those stay allowed; nothing may be loaded from anywhere else, no
 * other site can frame these pages, and plugins are off. React only needs eval while
 * developing.
 */
const PAGE_POLICY = policy([
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
]);

/**
 * The Python worker gets its own policy, because a worker follows the policy
 * sent with its own script. It may load Pyodide from the CDN and compile it.
 * The player's code runs in here anyway, so eval adds nothing an attacker lacks.
 */
const WORKER_POLICY = policy([
  "default-src 'self'",
  `script-src 'self' ${PYODIDE_HOST} 'wasm-unsafe-eval' 'unsafe-eval'`,
  `connect-src 'self' ${PYODIDE_HOST}`,
  "object-src 'none'",
  "base-uri 'none'",
]);

const SHARED_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: [...SHARED_HEADERS, { key: "Content-Security-Policy", value: PAGE_POLICY }] },
      // Listed after the general rule, so it replaces that policy for the worker script.
      { source: "/py-worker.js", headers: [{ key: "Content-Security-Policy", value: WORKER_POLICY }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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

import type { NextConfig } from "next";

// Header keamanan untuk setiap respons (pola dari digides).
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), serial=()" },
];

const nextConfig: NextConfig = {
  // Build di laptop/CI, lalu salin .next/standalone ke server (lihat docs/ARSITEKTUR.md).
  output: "standalone",
  // Tautan antarhalaman diperiksa TypeScript.
  typedRoutes: true,
  poweredByHeader: false,
  // Unggahan lewat Server Action: Excel Instrumen (maks 5 MB) dan bukti (maks 10 MB per berkas).
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
    // forbidden() → HTTP 403 dengan halaman app/forbidden.tsx (dipakai requireRole).
    authInterrupts: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

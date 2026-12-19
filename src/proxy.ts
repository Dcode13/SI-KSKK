import { NextResponse, type NextRequest } from "next/server";
import { NAMA_COOKIE_KANDIDAT } from "@/core/auth/cookie";

// Pemeriksaan ringan tanpa database: permintaan tanpa cookie sesi diarahkan
// ke /masuk. Keabsahan sesi tetap diperiksa requireUser/requireRole di setiap
// halaman dan action (panduan keamanan Next 16: jangan hanya mengandalkan proxy).
export function proxy(request: NextRequest) {
  const adaCookie = NAMA_COOKIE_KANDIDAT.some((n) => request.cookies.has(n));
  if (!adaCookie) {
    return NextResponse.redirect(new URL("/masuk", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Semua rute kecuali halaman masuk, health check, aset Next, dan berkas publik.
  matcher: ["/((?!masuk|api/health|_next/|brand/|favicon.ico|icon.png|robots.txt).*)"],
};

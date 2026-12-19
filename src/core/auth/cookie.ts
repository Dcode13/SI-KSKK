import { KEBIJAKAN } from "./kebijakan";

// Di produksi (HTTPS) awalan __Host- memaksa cookie Secure, Path=/, tanpa Domain.
export function namaCookieSesi(): string {
  return process.env.NODE_ENV === "production" ? "__Host-sikskk_sesi" : "sikskk_sesi";
}

/** Dipakai proxy.ts (tanpa akses database) untuk mengecek keberadaan cookie. */
export const NAMA_COOKIE_KANDIDAT = ["__Host-sikskk_sesi", "sikskk_sesi"] as const;

export function opsiCookieSesi() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: KEBIJAKAN.sesiMaksJam * 60 * 60,
  };
}

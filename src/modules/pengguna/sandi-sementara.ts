import { randomInt } from "node:crypto";

// Tanpa huruf/angka yang mudah tertukar (0/o, 1/l/i), supaya mudah disalin dari layar atau kertas.
const HURUF = "abcdefghjkmnpqrstuvwxyz23456789";

/** Kata sandi sementara acak, mis. "k7pm-x3wd-9hta" (sekitar 59 bit). Wajib diganti saat pertama masuk. */
export function buatSandiSementara(): string {
  const blok = () => Array.from({ length: 4 }, () => HURUF[randomInt(HURUF.length)]).join("");
  return `${blok()}-${blok()}-${blok()}`;
}

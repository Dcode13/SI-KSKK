import { createHash, randomBytes } from "node:crypto";

/** Token sesi acak 256-bit, dikirim ke peramban lewat cookie. */
export function buatToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Yang disimpan di database hanya hash-nya. */
export function hashToken(token: string): Buffer {
  return createHash("sha256").update(token, "utf8").digest();
}

/** Bentuk token yang sah: 43 karakter base64url. Menolak cookie sampah lebih awal. */
export function bentukTokenSah(token: string | undefined | null): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

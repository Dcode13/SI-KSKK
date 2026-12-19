import { hash, verify } from "@node-rs/argon2";

// Argon2id dengan parameter bawaan pustaka (19 MiB, 2 iterasi, 1 thread),
// yaitu konfigurasi minimum yang dianjurkan OWASP.

export function hashSandi(sandi: string): Promise<string> {
  return hash(sandi);
}

export async function cocokSandi(hashTersimpan: string, sandi: string): Promise<boolean> {
  try {
    return await verify(hashTersimpan, sandi);
  } catch {
    return false; // hash rusak dianggap tidak cocok, bukan galat server
  }
}

// Hash tiruan untuk akun yang tidak ada, supaya waktu jawab sama dengan akun
// yang ada (mencegah menebak NIP/username dari lamanya respons).
let hashTiruan: Promise<string> | undefined;
export async function verifikasiTiruan(sandi: string): Promise<false> {
  hashTiruan ??= hash("sandi-tiruan-untuk-penyamaan-waktu");
  await cocokSandi(await hashTiruan, sandi);
  return false;
}

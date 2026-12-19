import type { PoolConfig } from "pg";

type Lingkungan = Record<string, string | undefined>;

/**
 * Opsi pool pg untuk aplikasi.
 *
 * Di Vercel tiap instans fungsi punya pool sendiri, dan instans yang dibekukan tidak menutup
 * koneksinya. Pooler Supabase mode Session (port 5432) memberi satu slot per koneksi klien, dibatasi
 * pool_size (15 di paket kecil): dua instans dengan pool 10 sudah menghabiskannya, lalu setiap halaman
 * gagal dengan "EMAXCONNSESSION max clients reached in session mode" (Beranda dan menu lain tidak
 * bisa dibuka, kotak Masuk cepat hilang). Mode Transaction (port 6543) hanya memakai koneksi server
 * selama satu kueri atau transaksi, jadi koneksi menganggur tidak memakan slot. Aplikasi ini tidak
 * memakai fitur yang butuh mode Session (SET, advisory lock, LISTEN, prepared statement bernama).
 */
export function opsiPool(connectionString: string, max?: number, lingkungan: Lingkungan = process.env): PoolConfig {
  const serverless = Boolean(lingkungan.VERCEL);
  return {
    connectionString: serverless ? keModeTransaksi(connectionString) : connectionString,
    max: max ?? (Number(lingkungan.DB_POOL_MAX) || (serverless ? 5 : 10)),
    // Di Vercel koneksi menganggur dilepas lebih cepat, selagi instansnya masih hidup.
    idleTimeoutMillis: serverless ? 5_000 : 10_000,
    // Bila pooler penuh, gagal dalam 10 detik dengan galat yang jelas, bukan menggantung sampai batas waktu fungsi.
    connectionTimeoutMillis: 10_000,
  };
}

/** Alamat Session pooler Supabase (…pooler.supabase.com:5432) diganti ke Transaction pooler (port 6543). */
export function keModeTransaksi(connectionString: string): string {
  let u: URL;
  try {
    u = new URL(connectionString);
  } catch {
    return connectionString;
  }
  if (!u.hostname.endsWith(".pooler.supabase.com") || u.port !== "5432") return connectionString;
  // Ganti teksnya saja: URL.toString() bisa mengubah penulisan kata sandi.
  return connectionString.replace(`@${u.hostname}:5432/`, `@${u.hostname}:6543/`);
}

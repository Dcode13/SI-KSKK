import "server-only";
import { bersihkanNama, deteksiJenis, JENIS_DIIZINKAN, tulisBerkas, UKURAN_MAKS_BERKAS } from "@/core/berkas";
import type { DbAtauTx } from "@/core/db";
import * as repo from "./repository";

export interface Unggahan { nama: string; isi: Uint8Array }
export type Lampiran = { nama_asli: string; tipe: string; ukuran: number; sha256: string; lokasi: string };

/** Memeriksa dan menulis lampiran ke disk; barisnya disimpan di transaksi pemanggil. */
export async function siapkanLampiran(b: Unggahan | null): Promise<{ ok: true; lampiran: Lampiran | null } | { ok: false; pesan: string; kolom: string }> {
  if (!b) return { ok: true, lampiran: null };
  const gagal = (pesan: string) => ({ ok: false as const, pesan, kolom: "berkas" });
  if (b.isi.byteLength === 0) return gagal("Berkas kosong.");
  if (b.isi.byteLength > UKURAN_MAKS_BERKAS) return gagal("Ukuran berkas maksimal 10 MB.");
  const nama = bersihkanNama(b.nama);
  const jenis = deteksiJenis(b.isi, nama);
  if (!jenis) return gagal(`Jenis berkas tidak diizinkan. Gunakan ${Object.values(JENIS_DIIZINKAN).map((j) => j.label).join(", ")}.`);
  const t = await tulisBerkas(b.isi, jenis);
  return { ok: true, lampiran: { nama_asli: nama, tipe: jenis.mime, ukuran: b.isi.byteLength, sha256: t.sha256, lokasi: t.lokasi } };
}

export const simpanLampiran = (tx: DbAtauTx, l: Lampiran | null, olehId: string) => (l ? repo.simpanBerkas(tx, { ...l, diunggah_oleh: olehId }) : Promise.resolve(null));

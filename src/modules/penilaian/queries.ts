import "server-only";
import type { PenggunaSesi } from "@/core/auth/peran";
import { cakupanAktif } from "@/core/auth/peran";
import { db } from "@/core/db";
import * as repo from "./repository";

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
import type { StatusRealisasi } from "./status";

export interface BuktiTampil {
  slot: number;
  berkasId: string;
  nama: string;
  tipe: string;
  ukuran: number;
}

export interface RealisasiTampil {
  id: string;
  status: StatusRealisasi;
  tglRealisasi: string | null;
  tautan: string | null;
  keterangan: string | null;
  /** Sudah diformat di server (WITA) supaya teks server dan peramban sama. */
  diajukanPada: string | null;
  diajukanOleh: string | null;
  /** Catatan pengembalian terakhir dari Sekretariat (ST-10). */
  catatanKembali: string | null;
  /** Hasil penetapan Sekretaris; hanya terisi bila terverifikasi. */
  hasil: { kecepatan: number | null; ketepatan: number | null; nilai: number | null; dinilai: boolean } | null;
  bukti: BuktiTampil[];
  riwayat: { waktu: string; aksi: string; catatan: string | null; nama: string | null }[];
}

/** Catatan riwayat yang hanya untuk Tim (usulan ketepatan belum final), tidak ditampilkan ke OPD. */
const CATATAN_INTERNAL = new Set(["teruskan", "kembalikan-sekretariat"]);

/**
 * Isian OPD pada satu periode, dikunci per `${opdId}:${kunci langkah}:${kejadian}` (kunci = id katalog atau id langkah OPD).
 * Tanpa cek peran: pemanggil (queries modul lain) wajib sudah memanggil requireRole.
 */
export async function dataRealisasiOpd(periodeTahun: number, opdIds: readonly string[]): Promise<Map<string, RealisasiTampil>> {
  const { realisasi, bukti, riwayat } = await repo.realisasiOpd(db(), periodeTahun, opdIds);
  const m = new Map<string, RealisasiTampil>();
  for (const r of realisasi) {
    m.set(`${r.opd_id}:${r.langkah_id ?? r.kegiatan_id}:${r.kejadian}`, {
      id: r.id,
      status: r.status,
      tglRealisasi: r.tgl_realisasi,
      tautan: r.tautan,
      keterangan: r.keterangan,
      diajukanPada: r.diajukan_pada ? formatWaktu(r.diajukan_pada) : null,
      diajukanOleh: r.diajukan_oleh_nama,
      catatanKembali: r.catatan_kembali,
      hasil: r.status === "terverifikasi"
        ? { kecepatan: r.skor_kecepatan, ketepatan: r.ketepatan_akhir, nilai: r.nilai_langkah === null ? null : Number(r.nilai_langkah), dinilai: r.dinilai ?? true }
        : null,
      bukti: bukti.filter((b) => b.realisasi_id === r.id).map((b) => ({ slot: b.slot, berkasId: b.berkas_id, nama: b.nama_asli, tipe: b.tipe, ukuran: b.ukuran })),
      riwayat: riwayat.filter((h) => h.realisasi_id === r.id).slice(0, 8).map((h) => ({ waktu: formatWaktu(h.waktu), aksi: h.aksi, catatan: CATATAN_INTERNAL.has(h.aksi) ? null : h.catatan, nama: h.nama })),
    });
  }
  return m;
}

const PERAN_LIHAT_SEMUA = ["sekretariat", "sekretaris", "ketua", "pengarah"];

/**
 * Berkas yang boleh diunduh pengguna, atau null (tidak ada / tidak berhak: sama-sama null
 * supaya keberadaan berkas tidak bocor). Pengunggah selalu boleh melihat berkasnya sendiri.
 */
export async function berkasUntukDiunduh(u: PenggunaSesi, berkasId: string) {
  const baris = await repo.pemilikBerkas(db(), berkasId);
  const b = baris[0];
  if (!b) return null;
  if (b.diunggah_oleh === u.id) return b;
  // Hanya bukti isian OPD; lampiran modul lain (mis. rekomendasi ke Bupati) diperiksa modulnya sendiri.
  if (PERAN_LIHAT_SEMUA.includes(u.peranAktif) && baris.some((x) => x.opd_id)) return b;
  const { opdIds, dimensi } = cakupanAktif(u);
  const boleh = baris.some(
    (x) =>
      ((u.peranAktif === "operator" || u.peranAktif === "kepala_opd") && x.opd_id && opdIds.includes(x.opd_id)) ||
      (u.peranAktif === "koordinator" && x.dimensi_no && dimensi.includes(x.dimensi_no)),
  );
  return boleh ? b : null;
}

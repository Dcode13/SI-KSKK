// Rumus nilai KSKK (Instrumen Monev, Sampul petunjuk 3–4). Murni, dipakai server, klien, dan tes.
import { selisihHari } from "@/core/lib/tanggal";

export type Skor = 0 | 50 | 100;

/**
 * PN-01 Kecepatan: 100 bila selesai sebelum/tepat batas, 50 bila terlambat s.d. 7 hari, 0 bila > 7 hari.
 * null bila batas belum bisa dihitung (langkah relatif peristiwa, berkelanjutan, dll.).
 */
export function skorKecepatan(batas: string | null, tglRealisasi: string): { skor: Skor; selisih: number } | null {
  if (!batas) return null;
  const selisih = selisihHari(batas, tglRealisasi);
  return { skor: selisih <= 0 ? 100 : selisih <= 7 ? 50 : 0, selisih };
}

/** Uraian selisih, mis. "3 hari terlambat", "tepat batas", "2 hari lebih awal". */
export function uraianSelisih(selisih: number): string {
  return selisih === 0 ? "tepat batas" : selisih > 0 ? `${selisih} hari terlambat` : `${-selisih} hari lebih awal`;
}

/** PN-02 usulan ketepatan dari kelengkapan butir bukti: semua → 100, sebagian → 50, kosong → 0. */
export function usulanKetepatan(terunggah: number, butir: number): Skor {
  return terunggah <= 0 ? 0 : terunggah >= butir ? 100 : 50;
}

/** KD-04: realisasi lebih awal dari batas sejauh ini dianggap tidak wajar dan perlu dikonfirmasi. */
export const HARI_TERLALU_AWAL = 90;

/**
 * Pemeriksaan otomatis untuk membantu pemeriksa (docs/ANALISIS-PROTOTIPE.md bagian 10).
 * Hanya peringatan: keputusan tetap di tangan Sekretariat.
 */
export function cekOtomatis(x: { tglRealisasi: string; batas: string | null; butir: number; terunggah: number; hariIni: string }): string[] {
  const hasil: string[] = [];
  if (x.terunggah < x.butir) hasil.push(`Bukti belum lengkap: ${x.terunggah} dari ${x.butir} butir terunggah.`);
  if (selisihHari(x.hariIni, x.tglRealisasi) > 0) hasil.push("Tanggal realisasi melewati hari ini.");
  if (x.batas && selisihHari(x.batas, x.tglRealisasi) < -HARI_TERLALU_AWAL) {
    hasil.push(`Realisasi lebih dari ${HARI_TERLALU_AWAL} hari sebelum batas. Pastikan tanggal dan buktinya sesuai.`);
  }
  if (!x.batas) hasil.push("Batas waktu belum bisa dihitung, jadi skor kecepatan belum ada. Periksa ketepatannya saja.");
  return hasil;
}

/**
 * PN-04 nilai langkah = (kecepatan + ketepatan) / 2. Bila kecepatan tidak bisa dihitung
 * (batas tanpa tanggal, mis. berkelanjutan), nilai = ketepatan saja.
 */
export function nilaiLangkah(kecepatan: Skor | null, ketepatan: Skor): number {
  return kecepatan === null ? ketepatan : (kecepatan + ketepatan) / 2;
}

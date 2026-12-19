// Peristiwa tingkat kabupaten yang menjadi acuan batas relatif ("15 hari setelah KDH dilantik").
// Tanggalnya dicatat Sekretariat; satu peristiwa bisa terjadi berkali-kali (mis. pelantikan tiap 5 tahun).
// Murni, dipakai server, klien, dan tes.
import { tambahBulan, tambahHari } from "@/core/lib/tanggal";
import type { AturanBatas } from "./aturan-batas";

export interface DefinisiPeristiwa {
  kunci: string;
  label: string;
  keterangan: string;
  /** Teks peristiwa di Instrumen yang dianggap sama. */
  pola: RegExp;
}

export const PERISTIWA_KABUPATEN: readonly DefinisiPeristiwa[] = [
  { kunci: "kdh_dilantik", label: "Pelantikan Bupati dan Wakil Bupati (KDH)", keterangan: "Acuan RPJMD dan Renstra PD, sekali per masa jabatan.", pola: /pelantikan kdh|kdh( (&|dan) wakil)? dilantik/i },
  { kunci: "konsultasi_rpjmd", label: "Hasil konsultasi Gubernur atas rancangan RPJMD diterima", keterangan: "Acuan penyempurnaan rancangan RPJMD.", pola: /^hasil konsultasi diterima$/i },
  { kunci: "musrenbang_rpjmd", label: "Musrenbang RPJMD", keterangan: "Acuan reviu RPJMD oleh APIP.", pola: /^musrenbang$/i },
  { kunci: "perda_rpjmd", label: "Penetapan Perda RPJMD", keterangan: "Acuan penetapan Renstra PD melalui Perbup.", pola: /perda rpjmd ditetapkan/i },
  { kunci: "kua_ppas", label: "Persetujuan bersama KUA-PPAS", keterangan: "Acuan penyusunan RKA OPD melalui Desk TAPD.", pola: /persetujuan kua-?ppas/i },
  { kunci: "lkpj_dprd", label: "LKPJ diterima DPRD", keterangan: "Acuan keputusan dan rekomendasi DPRD atas LKPJ.", pola: /lkpj diterima dprd/i },
];

/** Tanggal (YYYY-MM-DD) per kunci peristiwa. */
export type PetaPeristiwa = Readonly<Record<string, readonly string[]>>;

export function kunciPeristiwa(teks: string): DefinisiPeristiwa | null {
  return PERISTIWA_KABUPATEN.find((p) => p.pola.test(teks.trim())) ?? null;
}

/** Batas untuk satu tanggal peristiwa. */
export function batasDariPeristiwa(a: Extract<AturanBatas, { jenis: "relatif_peristiwa" }>, tanggal: string): string {
  if (a.arah !== "setelah" || a.jumlah === 0) return tanggal;
  switch (a.satuan) {
    case "bulan":
      return tambahBulan(tanggal, a.jumlah);
    case "minggu":
      return tambahHari(tanggal, 7 * a.jumlah, "hari");
    case "hari_kerja":
      return tambahHari(tanggal, a.jumlah, "hari_kerja");
    default:
      return tambahHari(tanggal, a.jumlah, "hari");
  }
}

export type HasilPeristiwa =
  | { keadaan: "tidak_dikenal" }
  | { keadaan: "belum_dicatat"; definisi: DefinisiPeristiwa }
  | { keadaan: "berlaku"; definisi: DefinisiPeristiwa; batas: string; tanggalPeristiwa: string }
  | { keadaan: "tidak_berlaku"; definisi: DefinisiPeristiwa; batasTerdekat: string };

/**
 * Batas relatif dalam tahun kerja: memakai kejadian peristiwa yang batasnya jatuh di tahun itu.
 * Bila ada tanggal peristiwa tetapi tidak ada yang batasnya jatuh di tahun itu, langkah tidak
 * berlaku tahun ini (mis. RPJMD saat tidak ada pelantikan).
 */
export function batasRelatifUntukTahun(
  a: Extract<AturanBatas, { jenis: "relatif_peristiwa" }>,
  tahunKerja: number,
  peta: PetaPeristiwa | undefined,
): HasilPeristiwa {
  const def = kunciPeristiwa(a.peristiwa);
  if (!def) return { keadaan: "tidak_dikenal" };
  const tanggal = [...(peta?.[def.kunci] ?? [])].sort();
  if (!tanggal.length) return { keadaan: "belum_dicatat", definisi: def };
  const pasangan = tanggal.map((t) => ({ t, b: batasDariPeristiwa(a, t) }));
  const cocok = pasangan.filter((x) => x.b.startsWith(`${tahunKerja}-`)).pop();
  if (cocok) return { keadaan: "berlaku", definisi: def, batas: cocok.b, tanggalPeristiwa: cocok.t };
  return { keadaan: "tidak_berlaku", definisi: def, batasTerdekat: pasangan[pasangan.length - 1]!.b };
}

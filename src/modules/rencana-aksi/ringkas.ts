// Ringkasan isian per kartu dimensi/bagian. Murni, dipakai server dan tes.
import type { NadaBatas } from "@/modules/master";
import { hitungKemajuan, hitungNilaiOpd, type LangkahNilai, type RealisasiTampil } from "@/modules/penilaian";

/** Peran OPD yang membuka rencana aksi. */
export const PERAN_OPD = ["operator", "kepala_opd"] as const;

/** Status yang sudah dianggap "diajukan" dari sisi OPD (tidak lagi dihitung lewat batas). */
const SUDAH_DIAJUKAN = new Set(["diajukan", "diperiksa", "terverifikasi"]);

export interface KejadianTampil {
  ke: number;
  label: string | null;
  batas: string | null;
  nada: NadaBatas;
  labelBatas: string;
  isian: RealisasiTampil | null;
}

/** Ringkasan sekumpulan kejadian untuk kartu dimensi/bagian. */
export function ringkasKejadian(kejadian: readonly KejadianTampil[]) {
  const belumAjukan = (x: KejadianTampil) => !x.isian || !SUDAH_DIAJUKAN.has(x.isian.status);
  const tanggal = kejadian.flatMap((x) => (x.batas ? [x.batas] : [])).sort();
  return {
    jumlah: kejadian.length,
    diajukan: kejadian.filter((x) => !belumAjukan(x)).length,
    draf: kejadian.filter((x) => x.isian?.status === "draf").length,
    dikembalikan: kejadian.filter((x) => x.isian?.status === "dikembalikan").length,
    lewat: kejadian.filter((x) => belumAjukan(x) && x.nada === "lewat").length,
    dekat: kejadian.filter((x) => belumAjukan(x) && x.nada === "dekat").length,
    awal: tanggal[0] ?? null,
    akhir: tanggal[tanggal.length - 1] ?? null,
  };
}

/**
 * Nilai OPD dari langkah yang sudah dimuat halaman, beserta jumlah isian per keadaan. Dipakai
 * Beranda dan Nilai OPD supaya angkanya selalu sama (PN-11). Kegiatan khusus tidak dihitung.
 */
export function nilaiDariLangkah(langkah: readonly { kunci: string; dimensiNo: number; dinilai: boolean; jenisBatas: string | null; kejadian: readonly KejadianTampil[] }[], hariIni: string) {
  const masukan: LangkahNilai[] = langkah.map((l) => ({
    kunci: l.kunci,
    dimensiNo: l.dimensiNo,
    dinilai: l.dinilai,
    bersyarat: l.jenisBatas === "bersyarat",
    periode: l.kejadian.map((x) => ({ status: x.isian?.status ?? null, nilai: x.isian?.hasil?.nilai ?? null, batas: x.batas })),
  }));
  return { hasil: hitungNilaiOpd(masukan, hariIni), kemajuan: hitungKemajuan(masukan, hariIni) };
}

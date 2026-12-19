// Hitung nilai KSKK (PN-04 s.d. PN-11; keputusan 0004, 0005, dan 0007). Murni: satu fungsi untuk semua
// menu (Nilai OPD, rekap Tim, laporan) supaya angkanya selalu sama (PN-11).
import { selisihHari } from "@/core/lib/tanggal";

/** PN-05: langkah yang belum dikirim dan sudah lewat batas lebih dari ini dinilai 0. */
export const HARI_TOLERANSI_LAPOR = 7;

export type Kategori = "Sangat Baik" | "Baik" | "Cukup" | "Kurang" | "Sangat Kurang";

/** PN-10. */
export function kategoriNilai(nilai: number | null): Kategori | null {
  if (nilai === null) return null;
  if (nilai >= 85) return "Sangat Baik";
  if (nilai >= 70) return "Baik";
  if (nilai >= 55) return "Cukup";
  if (nilai >= 40) return "Kurang";
  return "Sangat Kurang";
}

/** Satu periode isian satu langkah (langkah sekali = satu periode). */
export interface PeriodeNilai {
  status: "draf" | "diajukan" | "diperiksa" | "dikembalikan" | "terverifikasi" | null;
  /** Nilai langkah hasil penetapan (terverifikasi). */
  nilai: number | null;
  batas: string | null;
}

export interface LangkahNilai {
  kunci: string;
  dimensiNo: number;
  /** false untuk kegiatan khusus OPD (keputusan 0004). */
  dinilai: boolean;
  /** Batas "jika ..." di Instrumen: baru ikut dihitung bila OPD mengirimkannya (keputusan 0007). */
  bersyarat: boolean;
  periode: readonly PeriodeNilai[];
}

export type KeadaanPeriode = "dinilai" | "tidak_dilaporkan" | "belum_dihitung";

/** Keadaan satu periode untuk penghitungan (PN-04 s.d. PN-06). */
export function keadaanPeriode(p: PeriodeNilai, hariIni: string): { keadaan: KeadaanPeriode; nilai: number | null } {
  if (p.status === "terverifikasi" && p.nilai !== null) return { keadaan: "dinilai", nilai: p.nilai };
  const belumDikirim = p.status === null || p.status === "draf";
  if (belumDikirim && p.batas && selisihHari(p.batas, hariIni) > HARI_TOLERANSI_LAPOR) return { keadaan: "tidak_dilaporkan", nilai: 0 };
  return { keadaan: "belum_dihitung", nilai: null };
}

const rata = (xs: readonly number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : null);

export interface HasilLangkah {
  kunci: string;
  dimensiNo: number;
  /** Rata-rata periode yang sudah dihitung; null bila belum ada. */
  rata: number | null;
  /** Rata-rata semua periode; yang belum dihitung bernilai 0. */
  capaian: number;
  dinilai: number;
  tidakDilaporkan: number;
  belumDihitung: number;
}

export interface HasilDimensi {
  dimensiNo: number;
  rata: number | null;
  capaian: number;
  /** Baru terisi bila semua langkah dimensi ini sudah punya nilai. */
  kategori: Kategori | null;
  /** Kategori `rata` saat ini, hanya untuk warna di grafik; bukan kategori yang ditetapkan. */
  kategoriRata: Kategori | null;
  langkahDihitung: number;
  langkahSemua: number;
}

export interface HasilNilaiOpd {
  /** Angka utama di semua menu: semua langkah dihitung, yang belum dinilai bernilai 0. */
  capaian: number;
  /** Mutu pekerjaan yang sudah dinilai saja; angka pendamping. */
  rata: number | null;
  /** Baru terisi bila semua dimensi sudah punya nilai; diambil dari `rata`. */
  kategori: Kategori | null;
  kategoriRata: Kategori | null;
  dimensi: HasilDimensi[];
  langkah: HasilLangkah[];
  ringkas: { terverifikasi: number; tidakDilaporkan: number; belumDihitung: number };
}

const isiNilai = (xs: readonly { rata: number | null }[]) => xs.flatMap((x) => (x.rata === null ? [] : [x.rata]));

/**
 * Nilai satu OPD (keputusan 0005 dan 0007), bertingkat: periode → langkah → dimensi → OPD, setiap
 * tingkat berbobot sama. Setelah semua langkah dinilai, `capaian` sama dengan `rata`.
 * Kegiatan khusus OPD tidak ikut dihitung (keputusan 0004).
 */
export function hitungNilaiOpd(langkah: readonly LangkahNilai[], hariIni: string): HasilNilaiOpd {
  const dikirim = (l: LangkahNilai) => l.periode.some((p) => p.status !== null && p.status !== "draf");
  const hasilLangkah: HasilLangkah[] = langkah
    .filter((l) => l.dinilai && l.periode.length > 0 && (!l.bersyarat || dikirim(l)))
    .map((l) => {
      const k = l.periode.map((p) => keadaanPeriode(p, hariIni));
      return {
        kunci: l.kunci,
        dimensiNo: l.dimensiNo,
        rata: rata(k.flatMap((x) => (x.nilai === null ? [] : [x.nilai]))),
        capaian: rata(k.map((x) => x.nilai ?? 0)) ?? 0,
        dinilai: k.filter((x) => x.keadaan === "dinilai").length,
        tidakDilaporkan: k.filter((x) => x.keadaan === "tidak_dilaporkan").length,
        belumDihitung: k.filter((x) => x.keadaan === "belum_dihitung").length,
      };
    });
  const nomor = [...new Set(hasilLangkah.map((l) => l.dimensiNo))].sort((a, b) => a - b);
  const dimensi: HasilDimensi[] = nomor.map((no) => {
    const isi = hasilLangkah.filter((l) => l.dimensiNo === no);
    const nilai = rata(isiNilai(isi));
    const langkahDihitung = isi.filter((l) => l.rata !== null).length;
    return {
      dimensiNo: no, rata: nilai, capaian: rata(isi.map((l) => l.capaian)) ?? 0,
      kategori: langkahDihitung === isi.length ? kategoriNilai(nilai) : null, kategoriRata: kategoriNilai(nilai), langkahDihitung, langkahSemua: isi.length,
    };
  });
  const nilai = rata(isiNilai(dimensi));
  return {
    capaian: rata(dimensi.map((d) => d.capaian)) ?? 0,
    rata: nilai,
    kategori: dimensi.length > 0 && dimensi.every((d) => d.rata !== null) ? kategoriNilai(nilai) : null,
    kategoriRata: kategoriNilai(nilai),
    dimensi,
    langkah: hasilLangkah,
    ringkas: {
      terverifikasi: hasilLangkah.reduce((n, l) => n + l.dinilai, 0),
      tidakDilaporkan: hasilLangkah.reduce((n, l) => n + l.tidakDilaporkan, 0),
      belumDihitung: hasilLangkah.reduce((n, l) => n + l.belumDihitung, 0),
    },
  };
}

/** Peringkat menurut capaian: nilai sama = peringkat sama (1, 2, 2, 4). Capaian 0 belum berperingkat. */
export function peringkatCapaian(capaian: number, semua: readonly number[]): number | null {
  return capaian > 0 ? semua.filter((x) => x > capaian).length + 1 : null;
}

export interface KemajuanIsian { terverifikasi: number; diproses: number; dikembalikan: number; tidakDilaporkan: number; belum: number }

/** Jumlah isian per keadaan; setiap isian masuk tepat satu. Kegiatan khusus tidak dihitung. */
export function hitungKemajuan(langkah: readonly LangkahNilai[], hariIni: string): KemajuanIsian {
  const k: KemajuanIsian = { terverifikasi: 0, diproses: 0, dikembalikan: 0, tidakDilaporkan: 0, belum: 0 };
  for (const p of langkah.filter((l) => l.dinilai).flatMap((l) => l.periode)) {
    if (p.status === "terverifikasi") k.terverifikasi++;
    else if (p.status === "diajukan" || p.status === "diperiksa") k.diproses++;
    else if (p.status === "dikembalikan") k.dikembalikan++;
    else if (keadaanPeriode(p, hariIni).keadaan === "tidak_dilaporkan") k.tidakDilaporkan++;
    else k.belum++;
  }
  return k;
}

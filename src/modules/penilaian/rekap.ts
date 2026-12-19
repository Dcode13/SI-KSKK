import "server-only";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import { dataLangkahOpd, type LangkahOpd } from "@/modules/rencana-opd";
import { hitungKemajuan, hitungNilaiOpd, kategoriNilai, peringkatCapaian, type HasilNilaiOpd, type Kategori, type KemajuanIsian, type LangkahNilai } from "./nilai";
import { dataRealisasiOpd, type RealisasiTampil } from "./queries";
import * as repo from "./repository";

// Rekap nilai KSKK semua OPD untuk Tim (PN-09, PN-11; keputusan 0005).

export const PERAN_REKAP = ["sekretariat", "sekretaris", "ketua", "pengarah"] as const;

/** Masukan hitung nilai satu OPD dari daftar langkahnya dan isian realisasinya (satu-satunya jalur, PN-11). */
export function langkahNilaiDari(langkah: readonly LangkahOpd[], isian: Map<string, RealisasiTampil>, opdId: string): LangkahNilai[] {
  return langkah.map((l) => ({
    kunci: l.kunci,
    dimensiNo: l.dimensiNo,
    dinilai: l.dinilai,
    bersyarat: l.jenisBatas === "bersyarat",
    periode: l.kejadian.map((x) => {
      const i = isian.get(`${opdId}:${l.kunci}:${x.ke}`);
      return { status: i?.status ?? null, nilai: i?.hasil?.nilai ?? null, batas: x.batas };
    }),
  }));
}

const rata = (xs: readonly number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : null);

export interface BarisRekap {
  opdId: string;
  nama: string;
  singkatan: string | null;
  hasil: HasilNilaiOpd;
  kemajuan: KemajuanIsian;
  peringkat: number | null;
}

async function semuaOpd(hariIni: string) {
  const opd = await repo.daftarOpdAktif(db());
  const data = await dataLangkahOpd(opd.map((o) => o.id), hariIni);
  if (!data) return null;
  const isian = await dataRealisasiOpd(data.periode.tahun, opd.map((o) => o.id));
  const baris: BarisRekap[] = opd.map((o) => {
    const masukan = langkahNilaiDari(data.perOpd.get(o.id)!.langkah, isian, o.id);
    return { opdId: o.id, nama: o.nama, singkatan: o.singkatan, peringkat: null, hasil: hitungNilaiOpd(masukan, hariIni), kemajuan: hitungKemajuan(masukan, hariIni) };
  });
  const capaian = baris.map((b) => b.hasil.capaian);
  for (const b of baris) b.peringkat = peringkatCapaian(b.hasil.capaian, capaian);
  // Capaian tertinggi dulu; capaian sama diurutkan menurut nama.
  baris.sort((a, b) => b.hasil.capaian - a.hasil.capaian || a.nama.localeCompare(b.nama));
  return { data, baris };
}

/** Peringkat OPD milik pengguna sendiri (keputusan 0007). Nilai dan nama OPD lain tidak ikut dikembalikan. */
export async function dataPeringkatSendiri(u: PenggunaSesi, hariIni: string): Promise<{ peringkat: number | null; dari: number } | null> {
  const opdId = cakupanAktif(u).opdIds[0];
  if ((u.peranAktif !== "operator" && u.peranAktif !== "kepala_opd") || !opdId) throw new AksesDitolak();
  const x = await semuaOpd(hariIni);
  const b = x?.baris.find((y) => y.opdId === opdId);
  return x && b ? { peringkat: b.peringkat, dari: x.baris.length } : null;
}

export async function dataRekapNilai(u: PenggunaSesi, hariIni: string, opdDipilih?: string | null) {
  if (!(PERAN_REKAP as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
  const x = await semuaOpd(hariIni);
  if (!x) return { periode: null } as const;
  const { data, baris } = x;
  const { periode, katalog } = data;
  const isi = (xs: (number | null | undefined)[]) => xs.flatMap((n) => (n === null || n === undefined ? [] : [n]));
  // PN-09: semua OPD ikut dihitung, yang belum punya nilai bercapaian 0.
  const capaianKabupaten = rata(baris.map((b) => b.hasil.capaian)) ?? 0;
  const rataKabupaten = rata(isi(baris.map((b) => b.hasil.rata)));
  const dimensi = katalog.dimensi.map((d) => {
    const milik = baris.flatMap((b) => b.hasil.dimensi.filter((y) => y.dimensiNo === d.no));
    return { no: d.no, nama: d.nama, capaian: rata(milik.map((m) => m.capaian)), rata: rata(isi(milik.map((m) => m.rata))) };
  });
  const sebaran = (["Sangat Baik", "Baik", "Cukup", "Kurang", "Sangat Kurang"] as Kategori[]).map((k) => ({ kategori: k, jumlah: baris.filter((b) => b.hasil.kategori === k).length }));

  const pilih = opdDipilih ? baris.find((b) => b.opdId === opdDipilih) ?? null : null;
  const langkahPilih = pilih
    ? Object.fromEntries(data.perOpd.get(pilih.opdId)!.langkah.map((l) => [l.kunci, { kode: l.kode, langkah: l.langkah }]))
    : null;

  return {
    periode,
    baris,
    /** Jumlah isian semua OPD per keadaan. */
    kemajuan: baris.reduce<KemajuanIsian>(
      (a, b) => ({ terverifikasi: a.terverifikasi + b.kemajuan.terverifikasi, diproses: a.diproses + b.kemajuan.diproses, dikembalikan: a.dikembalikan + b.kemajuan.dikembalikan, tidakDilaporkan: a.tidakDilaporkan + b.kemajuan.tidakDilaporkan, belum: a.belum + b.kemajuan.belum }),
      { terverifikasi: 0, diproses: 0, dikembalikan: 0, tidakDilaporkan: 0, belum: 0 },
    ),
    capaianKabupaten,
    rataKabupaten,
    /** Baru terisi bila semua OPD sudah berkategori. */
    kategoriKabupaten: baris.length > 0 && baris.every((b) => b.hasil.kategori) ? kategoriNilai(rataKabupaten) : null,
    opdBernilai: baris.filter((b) => b.hasil.rata !== null).length,
    dimensi,
    sebaran,
    pilih,
    langkahPilih,
  } as const;
}

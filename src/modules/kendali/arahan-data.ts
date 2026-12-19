import "server-only";
import { cache } from "react";
import type { PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import { selisihHari } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan } from "@/modules/master";
import { aksiArahan, type Penerima, type StatusArahan } from "./arahan-aturan";
import * as repo from "./arahan-repository";
import { cakupanArahan } from "./arahan-service";
import { jejak as jejakRekomendasi, namaDimensi, satu as satuRekomendasi } from "./repository";

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const namaPenerima = (a: { penerima: Penerima; dimensi_no: number | null; dimensi_nama: string | null; opd_nama: string | null }) =>
  a.penerima === "opd" ? a.opd_nama ?? "OPD" : a.penerima === "koordinator" ? `Koordinator Dimensi ${a.dimensi_no}` : a.penerima === "sekretaris" ? "Sekretaris Tim" : "Sekretariat";

const berjalan = (s: StatusArahan) => s === "terbuka" || s === "dilaporkan";
const lewat = (a: { status: StatusArahan; tenggat: string }, hariIni: string) => berjalan(a.status) && selisihHari(a.tenggat, hariIni) > 0;

export interface ArahanRingkas { id: string; penerima: string; judul: string; tenggat: string; status: StatusArahan; lewatTenggat: boolean }

/** Arahan yang diturunkan dari satu rekomendasi (KM-07, KM-08). Pemanggil sudah memeriksa hak atas rekomendasinya. */
export async function arahanRekomendasi(rekomendasiId: string, hariIni: string): Promise<ArahanRingkas[]> {
  return (await repo.dariRekomendasi(db(), rekomendasiId)).map((a) => ({ id: a.id, penerima: namaPenerima(a), judul: a.judul, tenggat: a.tenggat, status: a.status, lewatTenggat: lewat(a, hariIni) }));
}

/**
 * Untuk angka menu dan pemberitahuan: yang harus dikerjakan penerima, atau laporan yang menunggu Sekda.
 * Menu samping dan banner arahan memakainya dalam permintaan yang sama, jadi disimpan per render.
 */
export const ringkasArahan = cache(async (u: PenggunaSesi) => {
  const c = cakupanArahan(u);
  return { ketua: c.jenis === "ketua", ...(await repo.hitungPerlu(db(), c)) };
});

export async function dataArahan(u: PenggunaSesi, diminta: { buka: string | null; baru: boolean; rekomendasi: string | null }, hariIni: string) {
  const c = cakupanArahan(u);
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { periode: null } as const;
  const ketua = c.jenis === "ketua";
  const arahan = (await repo.daftar(db(), c, periode.tahun)).map((a) => ({
    id: a.id, versi: a.versi, penerima: namaPenerima(a), judul: a.judul, isi: a.isi, tenggat: a.tenggat, status: a.status, dibuatPada: formatWaktu(a.dibuat_pada),
    rekomendasiId: ketua ? a.rekomendasi_id : null, dariBupati: a.rekomendasi_id !== null, lewatTenggat: lewat(a, hariIni), aksi: aksiArahan(c.jenis, a.status),
    perlu: a.status === (ketua ? "dilaporkan" : "terbuka"),
  }));
  const dibuka = diminta.buka ? arahan.find((a) => a.id === diminta.buka) ?? null : null;
  const formulir = ketua && (diminta.baru || diminta.rekomendasi) ? await dataFormulir(diminta.rekomendasi) : null;
  return {
    periode,
    ketua,
    arahan,
    dibuka,
    jejak: dibuka
      ? (await repo.jejak(db(), dibuka.id)).map((j) => ({ waktu: formatWaktu(j.waktu), aksi: j.aksi, catatan: j.catatan, peran: j.peran, nama: j.nama, berkas: j.berkas_id ? { id: j.berkas_id, nama: j.nama_asli! } : null }))
      : [],
    formulir,
  } as const;
}

/** Pilihan penerima beserta keterangan akun, dan isian awal dari keputusan Bupati (KM-07). */
async function dataFormulir(rekomendasiId: string | null) {
  const [opd, dimensi, akun, r] = await Promise.all([
    repo.daftarOpd(db()), namaDimensi(db()), repo.peranBerakun(db()), rekomendasiId ? satuRekomendasi(db(), { jenis: "ketua" }, rekomendasiId) : undefined,
  ]);
  const catatanBupati = r ? (await jejakRekomendasi(db(), r.id)).findLast((j) => j.peran === "pengarah")?.catatan : null;
  return {
    penerima: [
      { kelompok: "Tim", isi: [{ nilai: "sekretaris", label: "Sekretaris Tim", berakun: akun.some((a) => a.peran === "sekretaris") }, { nilai: "sekretariat", label: "Sekretariat", berakun: akun.some((a) => a.peran === "sekretariat") }] },
      { kelompok: "Koordinator Dimensi", isi: dimensi.map((d) => ({ nilai: `koordinator:${d.no}`, label: `${d.no}. ${d.nama}`, berakun: akun.some((a) => a.peran === "koordinator" && a.dimensi_no === d.no) })) },
      { kelompok: "Perangkat daerah", isi: opd.map((o) => ({ nilai: `opd:${o.id}`, label: o.nama, berakun: akun.some((a) => a.opd_id === o.id) })) },
    ],
    awal: r
      ? { rekomendasiId: r.id, judul: r.isu, isi: [r.usulan, catatanBupati && `Catatan Bupati: ${catatanBupati}`].filter(Boolean).join("\n\n"), penerima: [`koordinator:${r.dimensi_no}`] }
      : null,
  };
}

/** Lampiran arahan yang boleh dibuka pengguna ini, atau null. Satu berkas bisa dipakai beberapa penerima. */
export async function lampiranArahan(u: PenggunaSesi, berkasId: string) {
  if (u.peranAktif === "pengarah" || u.peranAktif === "admin") return null;
  const c = cakupanArahan(u);
  for (const b of await repo.lampiran(db(), berkasId)) if (await repo.satu(db(), c, b.arahan_id)) return b;
  return null;
}

// Pelaksana langkah katalog dan siapa yang wajib melaksanakannya. Murni, dipakai server dan tes.
import type { PelaksanaLangkah } from "@/core/db";

export const LABEL_PELAKSANA: Record<PelaksanaLangkah, string> = {
  semua_opd: "Semua OPD",
  opd_tertentu: "OPD tertentu",
  kabupaten: "Kabupaten",
  belum_ditentukan: "Belum ditentukan",
};

export const URAIAN_PELAKSANA: Record<PelaksanaLangkah, string> = {
  semua_opd: "Wajib bagi setiap perangkat daerah",
  opd_tertentu: "Hanya OPD yang dipilih (mis. Bappeda, Badan Keuangan)",
  kabupaten: "Tonggak tingkat kabupaten (Bupati, TAPD, DPRD, Desa); tidak masuk daftar OPD",
  belum_ditentukan: "Sementara tampil di semua OPD sampai ditetapkan",
};

export const DAFTAR_PELAKSANA = Object.keys(LABEL_PELAKSANA) as PelaksanaLangkah[];

/**
 * Pelaksana boleh diatur selama katalog belum arsip, atau masih dipakai periode yang belum
 * ditutup (katalog periode berjalan menjadi arsip saat versi baru ditetapkan untuk tahun depan).
 */
export function bolehAturPelaksana(status: "draf" | "berlaku" | "arsip", dipakaiPeriodeAktif: boolean): boolean {
  return status !== "arsip" || dipakaiPeriodeAktif;
}

/**
 * Apakah langkah wajib bagi OPD dengan id `opdIds` (cakupan peran aktif).
 * 'belum_ditentukan' tetap tampil agar tidak ada langkah yang hilang sebelum Sekretariat menetapkan.
 */
export function berlakuBagiOpd(pelaksana: PelaksanaLangkah, opdLangkah: readonly string[], opdIds: readonly string[]): boolean {
  switch (pelaksana) {
    case "semua_opd":
    case "belum_ditentukan":
      return true;
    case "opd_tertentu":
      return opdLangkah.some((id) => opdIds.includes(id));
    case "kabupaten":
      return false;
  }
}

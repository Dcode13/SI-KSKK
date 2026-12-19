import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { dataTemplat } from "./data";
import { buatTemplat, namaBerkasTemplat } from "./templat";
import { dataKegiatanSekretariat } from "./sekretariat";
import { PERAN_SEKRETARIAT } from "./service";

export async function halamanKegiatanSekretariat() {
  return dataKegiatanSekretariat(await requireRole(PERAN_SEKRETARIAT));
}

/** Berkas templat Excel untuk satu OPD (pemanggil sudah memeriksa peran dan cakupan OPD). */
export async function buatTemplatOpd(opdId: string, opdNama: string, hariIni: string) {
  const isi = await dataTemplat(opdId, opdNama, hariIni);
  if (!isi) return null;
  return { nama: namaBerkasTemplat(opdNama, isi.tahun), isi: await buatTemplat(isi) };
}

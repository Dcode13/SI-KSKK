import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataAntrean, dataPeriksa, PERAN_TIM_PERIKSA } from "./pemeriksaan";
import { dataRekapNilai, PERAN_REKAP } from "./rekap";

// Kueri halaman pemeriksaan berkas (Sekretariat). Cek peran lewat requireRole (403).

export async function halamanAntrean() {
  const u = await requireRole(PERAN_TIM_PERIKSA);
  const hariIni = hariIniWita();
  return { hariIni, peran: u.peranAktif, ...(await dataAntrean(u, hariIni)) };
}

export async function halamanPeriksa(id: string) {
  const u = await requireRole(PERAN_TIM_PERIKSA);
  const hariIni = hariIniWita();
  const x = await dataPeriksa(u, id, hariIni);
  return x ? { ...x, peran: u.peranAktif } : null;
}

export async function halamanRekapNilai(opdDipilih?: string | null) {
  const u = await requireRole(PERAN_REKAP);
  const hariIni = hariIniWita();
  return { hariIni, ...(await dataRekapNilai(u, hariIni, opdDipilih)) };
}

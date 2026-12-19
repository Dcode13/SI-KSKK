import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataPantauan, dataRegister } from "./data";
import { dataCatatanOpd, PERAN_BACA_CATATAN } from "./catatan";
import { PERAN_KOORDINATOR } from "./service";

type Parameter = Record<string, string | string[] | undefined>;
const teks = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : null);

export async function halamanPantauan(sp: Parameter) {
  return dataPantauan(await requireRole(PERAN_KOORDINATOR), { dimensi: Number(sp.dimensi) || null, opd: teks(sp.opd), buka: teks(sp.buka) }, hariIniWita());
}

export async function halamanRegister(sp: Parameter) {
  return dataRegister(await requireRole(PERAN_KOORDINATOR), { dimensi: Number(sp.dimensi) || null, buka: teks(sp.buka), asal: teks(sp.asal) }, hariIniWita());
}

export async function halamanCatatan() {
  return dataCatatanOpd(await requireRole(PERAN_BACA_CATATAN), hariIniWita());
}

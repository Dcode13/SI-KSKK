import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataArahan } from "./arahan-data";
import { PERAN_ARAHAN } from "./arahan-service";
import { dataRekomendasiBupati } from "./data";
import { PERAN_REKOMENDASI } from "./service";

export async function halamanRekomendasiBupati(sp: Record<string, string | string[] | undefined>) {
  const teks = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : null);
  const uuid = (v: string | null) => (v && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) ? v : null);
  return dataRekomendasiBupati(await requireRole(PERAN_REKOMENDASI), { buka: uuid(teks(sp.buka)), masalah: uuid(teks(sp.masalah)) });
}

export async function halamanArahan(sp: Record<string, string | string[] | undefined>) {
  const uuid = (v: string | string[] | undefined) => (typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) ? v : null);
  const hariIni = hariIniWita();
  return { hariIni, ...(await dataArahan(await requireRole(PERAN_ARAHAN), { buka: uuid(sp.buka), baru: Boolean(sp.baru), rekomendasi: uuid(sp.rekomendasi) }, hariIni)) };
}

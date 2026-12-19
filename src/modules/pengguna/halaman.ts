import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { dataPengguna } from "./data";
import { PERAN_KELOLA_AKUN } from "./service";

export async function halamanPengguna() {
  return dataPengguna(await requireRole(PERAN_KELOLA_AKUN));
}

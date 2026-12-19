import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { dataOpd, PERAN_KELOLA_OPD } from "./service";

export async function halamanOpd() {
  return dataOpd(await requireRole(PERAN_KELOLA_OPD));
}

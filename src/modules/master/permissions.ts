import { AksesDitolak } from "@/core/auth/galat";
import type { KodePeran, PenggunaSesi } from "@/core/auth/peran";

/** Mengelola master (katalog, periode) adalah tugas Sekretariat (Diktum KEEMPAT). */
export const PERAN_KELOLA_MASTER: readonly KodePeran[] = ["sekretariat"];

/** Melihat katalog Instrumen: pengelola dan pimpinan tim. */
export const PERAN_LIHAT_KATALOG: readonly KodePeran[] = ["sekretariat", "sekretaris", "ketua"];

export function bolehKelola(u: PenggunaSesi): boolean {
  return PERAN_KELOLA_MASTER.includes(u.peranAktif);
}

/** Lapis kedua di service: action sudah memanggil requireRole, ini menjaga pemanggil lain. */
export function pastikanBolehKelola(u: PenggunaSesi): void {
  if (!bolehKelola(u)) throw new AksesDitolak();
}

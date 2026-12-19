import "server-only";
import { cache } from "react";
import type { PenggunaSesi } from "@/core/auth/peran";
import { jumlahRekomendasiPerlu, PERAN_ARAHAN, PERAN_REKOMENDASI, ringkasArahan } from "@/modules/kendali";
import { jumlahCatatanBaru, PERAN_BACA_CATATAN } from "@/modules/koordinator";

/** Angka merah di menu samping, per alamat menu. Kosong bila peran ini tidak punya menu berangka. */
export type AngkaMenu = Partial<Record<string, number>>;

// Sekali per permintaan: layout (menu samping) dan Beranda sama-sama memakainya saat halaman dibuka penuh.
export const angkaMenu = cache(async (u: PenggunaSesi): Promise<AngkaMenu> => {
  if (u.wajibGantiSandi) return {};
  const punya = (daftar: readonly string[]) => daftar.includes(u.peranAktif);
  const [catatan, rekomendasi, arahan] = await Promise.all([
    punya(PERAN_BACA_CATATAN) ? jumlahCatatanBaru(u) : null,
    punya(PERAN_REKOMENDASI) ? jumlahRekomendasiPerlu(u) : null,
    punya(PERAN_ARAHAN) ? ringkasArahan(u) : null,
  ]);
  return {
    ...(catatan !== null && { "/catatan": catatan }),
    ...(rekomendasi !== null && { "/rekomendasi": rekomendasi }),
    ...(arahan !== null && { "/arahan": arahan.jumlah }),
  };
});

import "server-only";
import type { DbAtauTx } from "@/core/db";

export interface EntriAudit {
  penggunaId?: string | null;
  peran?: string | null;
  /** Format 'modul.aksi', mis. 'autentikasi.masuk'. */
  aksi: `${string}.${string}`;
  entitas?: string;
  entitasId?: string;
  dataLama?: unknown;
  dataBaru?: unknown;
  ip?: string | null;
}

/** Mencatat log audit. Panggil di dalam transaksi yang sama dengan perubahannya. */
export async function catatAudit(dbx: DbAtauTx, e: EntriAudit): Promise<void> {
  await dbx
    .insertInto("log_audit")
    .values({
      pengguna_id: e.penggunaId ?? null,
      peran: e.peran ?? null,
      aksi: e.aksi,
      entitas: e.entitas ?? null,
      entitas_id: e.entitasId ?? null,
      data_lama: e.dataLama === undefined ? null : JSON.stringify(e.dataLama),
      data_baru: e.dataBaru === undefined ? null : JSON.stringify(e.dataBaru),
      ip: e.ip ?? null,
    })
    .execute();
}

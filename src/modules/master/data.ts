import "server-only";
import { db } from "@/core/db";
import type { AturanBatas } from "./aturan-batas";
import type { PetaPeristiwa } from "./peristiwa";
import * as repo from "./repository";

// Data master untuk modul lain. Tanpa cek peran: pemanggil wajib sudah memanggil
// requireRole/requireUser. Tidak bergantung pada Next.js, jadi aman untuk service dan tes.

/** Periode berjalan beserta katalog yang diikatnya, atau null. */
export async function dataPeriodeBerjalan() {
  return (await repo.periodeBerjalanDenganKatalog(db())) ?? null;
}

/** Dimensi, subbab, dan langkah satu versi katalog (aturan batas sudah berbentuk objek). */
export async function dataKatalog(versiId: string) {
  const d = db();
  const [dimensi, subbab, langkah, peta] = await Promise.all([repo.daftarDimensi(d), repo.subbabVersi(d, versiId), repo.langkahVersi(d, versiId), repo.petaOpdLangkah(d, versiId)]);
  return { dimensi, subbab, langkah: langkah.map((l) => ({ ...l, opd: peta.get(l.id) ?? [] })) };
}

/** Satu langkah katalog beserta OPD pelaksananya, atau null. */
export async function dataLangkah(langkahId: string) {
  const d = db();
  const l = await d
    .selectFrom("katalog_langkah")
    .select(["id", "versi_id", "dimensi_no", "langkah", "sumber_bukti", "aturan_batas", "pelaksana"])
    .where("id", "=", langkahId)
    .executeTakeFirst();
  if (!l) return null;
  const opd = await d.selectFrom("katalog_langkah_opd").select("opd_id").where("langkah_id", "=", langkahId).execute();
  return { ...l, aturan_batas: l.aturan_batas as AturanBatas, opd: opd.map((o) => o.opd_id) };
}

/** Tanggal peristiwa kabupaten per kunci (untuk menghitung batas relatif). */
export async function dataPeristiwa(): Promise<PetaPeristiwa> {
  const rows = await repo.daftarPeristiwa(db());
  const peta: Record<string, string[]> = {};
  for (const r of rows) (peta[r.kunci] ??= []).push(r.tanggal);
  return peta;
}

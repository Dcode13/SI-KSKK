import "server-only";
import { cache } from "react";
import { db } from "@/core/db";
import type { AturanBatas } from "./aturan-batas";
import type { PetaPeristiwa } from "./peristiwa";
import * as repo from "./repository";

// Data master untuk modul lain. Tanpa cek peran: pemanggil wajib sudah memanggil
// requireRole/requireUser. Tidak bergantung pada Next.js, jadi aman untuk service dan tes.

/**
 * Periode berjalan beserta katalog yang diikatnya, atau null. Banner, angka menu, dan isi halaman
 * memanggilnya dalam satu permintaan: cache React membuatnya satu kueri per render. Di luar render
 * (Server Action, tes) cache tidak aktif dan setiap panggilan membaca database.
 */
export const dataPeriodeBerjalan = cache(async () => (await repo.periodeBerjalanDenganKatalog(db())) ?? null);

/**
 * Dimensi, subbab, dan langkah satu versi katalog (aturan batas sudah berbentuk objek). Beberapa bagian
 * satu halaman (mis. Beranda OPD: catatan, rencana aksi, peringkat) memintanya bersamaan: disimpan per
 * render seperti dataPeriodeBerjalan. Pemanggil hanya membaca hasilnya, tidak mengubahnya.
 */
export const dataKatalog = cache(async (versiId: string) => {
  const d = db();
  const [dimensi, subbab, langkah, peta] = await Promise.all([repo.daftarDimensi(d), repo.subbabVersi(d, versiId), repo.langkahVersi(d, versiId), repo.petaOpdLangkah(d, versiId)]);
  return { dimensi, subbab, langkah: langkah.map((l) => ({ ...l, opd: peta.get(l.id) ?? [] })) };
});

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

/** Tanggal peristiwa kabupaten per kunci (untuk menghitung batas relatif). Disimpan per render, seperti dataKatalog. */
export const dataPeristiwa = cache(async (): Promise<PetaPeristiwa> => {
  const rows = await repo.daftarPeristiwa(db());
  const peta: Record<string, string[]> = {};
  for (const r of rows) (peta[r.kunci] ??= []).push(r.tanggal);
  return peta;
});

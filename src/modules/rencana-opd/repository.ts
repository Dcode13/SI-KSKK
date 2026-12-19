import "server-only";
import { sql } from "kysely";
import type { DbAtauTx } from "@/core/db";

// ---------- kegiatan khusus ----------

const KOLOM_KEGIATAN = [
  "k.id", "k.periode_tahun", "k.opd_id", "k.dimensi_no", "k.kode", "k.langkah", "k.variabel", "k.sumber_bukti", "k.batas", "k.target_ketepatan",
  "k.status", "k.catatan_sekretariat", "k.diajukan_pada", "k.diputuskan_pada", "k.dibuat_pada",
] as const;

export function kegiatanOpd(dbx: DbAtauTx, tahun: number, opdIds: readonly string[], hanyaDisahkan = false) {
  if (!opdIds.length) return Promise.resolve([]);
  let q = dbx.selectFrom("kegiatan_khusus as k").select([...KOLOM_KEGIATAN]).where("k.periode_tahun", "=", tahun).where("k.opd_id", "in", opdIds);
  if (hanyaDisahkan) q = q.where("k.status", "=", "disahkan");
  return q.orderBy("k.dimensi_no").orderBy("k.dibuat_pada").execute();
}

/** Kegiatan khusus semua OPD pada satu periode (untuk Sekretariat). */
export function kegiatanPeriode(dbx: DbAtauTx, tahun: number) {
  return dbx
    .selectFrom("kegiatan_khusus as k")
    .innerJoin("opd as o", "o.id", "k.opd_id")
    .innerJoin("dimensi as d", "d.no", "k.dimensi_no")
    .leftJoin("pengguna as p", "p.id", "k.dibuat_oleh")
    .select([...KOLOM_KEGIATAN, "o.nama as opd_nama", "o.singkatan as opd_singkatan", "d.nama as dimensi_nama", "p.nama as dibuat_oleh_nama"])
    .where("k.periode_tahun", "=", tahun)
    .orderBy("k.diajukan_pada")
    .orderBy("o.nama")
    .execute();
}

export function kunciKegiatan(tx: DbAtauTx, id: string) {
  return tx.selectFrom("kegiatan_khusus").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();
}

export interface IsiKegiatan {
  dimensi_no: number;
  kode: string | null;
  langkah: string;
  variabel: string | null;
  sumber_bukti: string | null;
  batas: string;
  target_ketepatan: string;
}

export async function tambahKegiatan(tx: DbAtauTx, k: IsiKegiatan & { periode_tahun: number; opd_id: string; dibuat_oleh: string }) {
  const r = await tx.insertInto("kegiatan_khusus").values(k).returning("id").executeTakeFirstOrThrow();
  return r.id;
}

export async function ubahKegiatan(tx: DbAtauTx, id: string, isi: IsiKegiatan) {
  await tx.updateTable("kegiatan_khusus").set(isi).where("id", "=", id).execute();
}

export async function hapusKegiatan(tx: DbAtauTx, id: string) {
  await tx.deleteFrom("kegiatan_khusus").where("id", "=", id).execute();
}

export async function ajukanKegiatan(tx: DbAtauTx, id: string) {
  await tx.updateTable("kegiatan_khusus").set({ status: "diajukan", diajukan_pada: sql<Date>`now()` }).where("id", "=", id).execute();
}

export async function putuskanKegiatan(tx: DbAtauTx, id: string, isi: { status: "disahkan" | "dikembalikan"; catatan: string | null; olehId: string }) {
  await tx
    .updateTable("kegiatan_khusus")
    .set({ status: isi.status, catatan_sekretariat: isi.catatan, diputuskan_oleh: isi.olehId, diputuskan_pada: sql<Date>`now()` })
    .where("id", "=", id)
    .execute();
}

// ---------- rincian tahapan ----------

export interface IsiRincian {
  kode: string | null;
  uraian: string;
  variabel: string | null;
  sumber_bukti: string | null;
  tanggal: string | null;
  target_ketepatan: string | null;
}

const KOLOM_RINCIAN = ["id", "opd_id", "langkah_id", "urutan", "kode", "uraian", "variabel", "sumber_bukti", "tanggal", "target_ketepatan"] as const;

export function rincianOpd(dbx: DbAtauTx, tahun: number, opdIds: readonly string[]) {
  if (!opdIds.length) return Promise.resolve([]);
  return dbx
    .selectFrom("rincian_tahapan")
    .select([...KOLOM_RINCIAN])
    .where("periode_tahun", "=", tahun)
    .where("opd_id", "in", opdIds)
    .orderBy("langkah_id")
    .orderBy("urutan")
    .execute();
}

/** Isian realisasi langkah ini sedang diproses Tim (butir buktinya tidak boleh bergeser). */
export async function isianTerkunci(tx: DbAtauTx, tahun: number, opdId: string, langkahId: string) {
  const r = await tx
    .selectFrom("realisasi")
    .select("id")
    .where("periode_tahun", "=", tahun)
    .where("opd_id", "=", opdId)
    .where("langkah_id", "=", langkahId)
    .where("status", "in", ["diajukan", "diperiksa", "terverifikasi"])
    .executeTakeFirst();
  return Boolean(r);
}

export async function tambahRincian(tx: DbAtauTx, r: IsiRincian & { periode_tahun: number; opd_id: string; langkah_id: string; dibuat_oleh: string }) {
  const akhir = await tx
    .selectFrom("rincian_tahapan")
    .select((e) => e.fn.max("urutan").as("m"))
    .where("periode_tahun", "=", r.periode_tahun)
    .where("opd_id", "=", r.opd_id)
    .where("langkah_id", "=", r.langkah_id)
    .executeTakeFirst();
  await tx.insertInto("rincian_tahapan").values({ ...r, urutan: Number(akhir?.m ?? 0) + 1 }).execute();
}

export function ambilRincian(tx: DbAtauTx, id: string, opdId: string) {
  return tx.selectFrom("rincian_tahapan").select(["id", "periode_tahun", "langkah_id"]).where("id", "=", id).where("opd_id", "=", opdId).executeTakeFirst();
}

export async function hapusRincian(tx: DbAtauTx, id: string, opdId: string) {
  const r = await tx.deleteFrom("rincian_tahapan").where("id", "=", id).where("opd_id", "=", opdId).executeTakeFirst();
  return Number(r.numDeletedRows) > 0;
}

/** Ganti seluruh rincian satu langkah dengan daftar baru (unggahan templat). */
export async function gantiRincian(tx: DbAtauTx, k: { periode_tahun: number; opd_id: string; langkah_id: string; dibuat_oleh: string }, rincian: readonly IsiRincian[]) {
  await tx.deleteFrom("rincian_tahapan").where("periode_tahun", "=", k.periode_tahun).where("opd_id", "=", k.opd_id).where("langkah_id", "=", k.langkah_id).execute();
  if (rincian.length) await tx.insertInto("rincian_tahapan").values(rincian.map((r, i) => ({ ...k, ...r, urutan: i + 1 }))).execute();
}

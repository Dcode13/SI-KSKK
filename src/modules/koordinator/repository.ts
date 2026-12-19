import "server-only";
import { sql, type Insertable } from "kysely";
import type { DbAtauTx } from "@/core/db";
import type { MasalahTabel } from "@/core/db/types";
import type { StatusMasalah } from "./aturan";

export const daftarOpd = (d: DbAtauTx) => d.selectFrom("opd").select(["id", "nama", "singkatan"]).where("aktif", "=", true).orderBy("nama").execute();

export const opdSah = async (d: DbAtauTx, ids: readonly string[]) =>
  (await d.selectFrom("opd").select("id").where("id", "in", [...ids]).where("aktif", "=", true).execute()).length === ids.length;

// ---------- rekomendasi ----------

export const tambahRekomendasi = (
  d: DbAtauTx,
  r: { periode_tahun: number; opd_id: string; dimensi_no: number; langkah_id: string | null; kegiatan_id: string | null; isi: string; dibuat_oleh: string },
) => d.insertInto("rekomendasi_langkah").values(r).returning("id").executeTakeFirstOrThrow();

export const rekomendasi = (d: DbAtauTx, tahun: number, opdIds: readonly string[], dimensi?: number) => {
  let q = d
    .selectFrom("rekomendasi_langkah as r")
    .innerJoin("pengguna as p", "p.id", "r.dibuat_oleh")
    .leftJoin("katalog_langkah as l", "l.id", "r.langkah_id")
    .leftJoin("kegiatan_khusus as k", "k.id", "r.kegiatan_id")
    .select((e) => [
      "r.id", "r.opd_id", "r.dimensi_no", "r.isi", "r.dibuat_pada", "p.nama",
      e.fn.coalesce("r.langkah_id", "r.kegiatan_id").as("kunci"), e.fn.coalesce("l.langkah", "k.langkah").as("langkah_nama"),
    ])
    .where("r.periode_tahun", "=", tahun)
    .where("r.opd_id", "in", opdIds.length ? [...opdIds] : ["00000000-0000-0000-0000-000000000000"])
    .orderBy("r.dibuat_pada", "desc");
  if (dimensi) q = q.where("r.dimensi_no", "=", dimensi);
  return q.execute();
};

// ---------- register masalah ----------

/** Masalah periode berjalan, ditambah masalah tahun lalu yang belum selesai. */
export const daftarMasalah = (d: DbAtauTx, tahun: number, dimensi: number) =>
  d
    .selectFrom("masalah as m")
    .innerJoin("pengguna as p", "p.id", "m.dibuat_oleh")
    .selectAll("m")
    .select("p.nama as dibuat_oleh_nama")
    .where("m.dimensi_no", "=", dimensi)
    .where((e) => e.or([e("m.periode_tahun", "=", tahun), e("m.status", "<>", "selesai")]))
    .orderBy("m.tenggat", (o) => o.asc().nullsLast())
    .orderBy("m.dibuat_pada", "desc")
    .execute();

/** Masalah yang melibatkan satu OPD: periode berjalan, ditambah tahun lalu yang belum selesai. Yang belum selesai di atas. */
export const masalahSatuOpd = (d: DbAtauTx, tahun: number, opdId: string) =>
  d
    .selectFrom("masalah as m")
    .innerJoin("masalah_opd as mo", "mo.masalah_id", "m.id")
    .innerJoin("pengguna as p", "p.id", "m.dibuat_oleh")
    .selectAll("m")
    .select("p.nama as dibuat_oleh_nama")
    .where("mo.opd_id", "=", opdId)
    .where((e) => e.or([e("m.periode_tahun", "=", tahun), e("m.status", "<>", "selesai")]))
    .orderBy((e) => e("m.status", "=", "selesai"))
    .orderBy("m.tenggat", (o) => o.asc().nullsLast())
    .orderBy("m.dibuat_pada", "desc")
    .execute();

export const opdMasalah = (d: DbAtauTx, ids: readonly string[]) =>
  ids.length
    ? d.selectFrom("masalah_opd as mo").innerJoin("opd as o", "o.id", "mo.opd_id").select(["mo.masalah_id", "o.id", "o.nama", "o.singkatan"]).where("mo.masalah_id", "in", [...ids]).orderBy("o.nama").execute()
    : Promise.resolve([]);

export const riwayatMasalah = (d: DbAtauTx, id: string) =>
  d.selectFrom("riwayat_masalah as h").leftJoin("pengguna as p", "p.id", "h.pengguna_id").select(["h.waktu", "h.aksi", "h.catatan", "p.nama"]).where("h.masalah_id", "=", id).orderBy("h.id", "desc").execute();

export const kunciMasalah = (d: DbAtauTx, id: string) => d.selectFrom("masalah").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();

export const tambahMasalah = async (d: DbAtauTx, m: Insertable<MasalahTabel>) => (await d.insertInto("masalah").values(m).returning("id").executeTakeFirstOrThrow()).id;

export const ubahMasalah = (
  d: DbAtauTx,
  id: string,
  m: { judul: string; penyebab: string; tindak_lanjut: string | null; penanggung_jawab: string | null; tenggat: string | null; lintas_sektor: boolean },
  naikVersi: boolean,
) => d.updateTable("masalah").set({ ...m, ...(naikVersi ? { versi: sql<number>`versi + 1` } : {}) }).where("id", "=", id).execute();

export async function gantiOpdMasalah(d: DbAtauTx, id: string, opdIds: readonly string[]) {
  await d.deleteFrom("masalah_opd").where("masalah_id", "=", id).execute();
  await d.insertInto("masalah_opd").values(opdIds.map((o) => ({ masalah_id: id, opd_id: o }))).execute();
}

export const ubahStatus = (d: DbAtauTx, id: string, ke: StatusMasalah, hasil?: string | null) =>
  d
    .updateTable("masalah")
    .set({ status: ke, versi: sql<number>`versi + 1`, selesai_pada: ke === "selesai" ? sql<Date>`now()` : null, ...(hasil !== undefined ? { hasil } : {}) })
    .where("id", "=", id)
    .execute();

export const catatRiwayat = (d: DbAtauTx, r: { masalah_id: string; pengguna_id: string; aksi: string; catatan: string | null }) =>
  d.insertInto("riwayat_masalah").values(r).execute();

// ---------- tanda sudah dibaca ----------

export async function hitungBelumDibaca(d: DbAtauTx, tahun: number, opdId: string, penggunaId: string): Promise<number> {
  const { rows } = await sql<{ n: number }>`
    SELECT (
      (SELECT count(*) FROM masalah m JOIN masalah_opd mo ON mo.masalah_id = m.id
        WHERE mo.opd_id = ${opdId} AND (m.periode_tahun = ${tahun} OR m.status <> 'selesai')
          AND NOT EXISTS (SELECT 1 FROM catatan_dibaca b WHERE b.pengguna_id = ${penggunaId} AND b.masalah_id = m.id AND b.versi >= m.versi))
      + (SELECT count(*) FROM rekomendasi_langkah r
        WHERE r.opd_id = ${opdId} AND r.periode_tahun = ${tahun}
          AND NOT EXISTS (SELECT 1 FROM catatan_dibaca b WHERE b.pengguna_id = ${penggunaId} AND b.rekomendasi_id = r.id))
    )::int AS n`.execute(d);
  return rows[0]!.n;
}

export const dibacaPengguna = (d: DbAtauTx, penggunaId: string) =>
  d.selectFrom("catatan_dibaca").select(["masalah_id", "rekomendasi_id", "versi"]).where("pengguna_id", "=", penggunaId).execute();

/** Versi terbaru catatan bila memang untuk OPD ini, selain itu null. */
export async function versiCatatan(d: DbAtauTx, jenis: "masalah" | "rekomendasi", id: string, opdId: string): Promise<number | null> {
  if (jenis === "rekomendasi") {
    return (await d.selectFrom("rekomendasi_langkah").select("id").where("id", "=", id).where("opd_id", "=", opdId).executeTakeFirst()) ? 1 : null;
  }
  const m = await d.selectFrom("masalah as m").innerJoin("masalah_opd as mo", "mo.masalah_id", "m.id").select("m.versi").where("m.id", "=", id).where("mo.opd_id", "=", opdId).executeTakeFirst();
  return m?.versi ?? null;
}

export const simpanDibaca = (d: DbAtauTx, b: { penggunaId: string; jenis: "masalah" | "rekomendasi"; id: string; versi: number }) =>
  d
    .insertInto("catatan_dibaca")
    .values({ pengguna_id: b.penggunaId, masalah_id: b.jenis === "masalah" ? b.id : null, rekomendasi_id: b.jenis === "rekomendasi" ? b.id : null, versi: b.versi })
    // Waktu baca pertama untuk versi itu dipertahankan; membuka ulang tidak mengubahnya.
    .onConflict((oc) => oc.constraint("catatan_dibaca_unik").doUpdateSet({ versi: b.versi, dibaca_pada: sql<Date>`now()` }).where("catatan_dibaca.versi", "<", b.versi))
    .execute();

/** Akun OPD aktif yang seharusnya membaca, beserta kapan dan versi berapa yang dibacanya. */
export const pembacaOpd = (d: DbAtauTx, jenis: "masalah" | "rekomendasi", id: string, opdIds: readonly string[]) =>
  d
    .selectFrom("peran_pengguna as pp")
    .innerJoin("pengguna as p", "p.id", "pp.pengguna_id")
    .innerJoin("opd as o", "o.id", "pp.opd_id")
    .leftJoin("catatan_dibaca as b", (j) => j.onRef("b.pengguna_id", "=", "p.id").on(jenis === "masalah" ? "b.masalah_id" : "b.rekomendasi_id", "=", id))
    .select(["p.nama", "o.nama as opd_nama", "b.dibaca_pada", "b.versi"])
    .where("pp.opd_id", "in", [...opdIds])
    .where("pp.peran", "in", ["operator", "kepala_opd"])
    .where("pp.aktif", "=", true)
    .where("p.aktif", "=", true)
    .orderBy("o.nama")
    .orderBy("p.nama")
    .execute();

import "server-only";
import { sql } from "kysely";
import type { DbAtauTx } from "@/core/db";
import { BERJALAN, type DasarData, type Keputusan, type StatusRekomendasi, type Urgensi } from "./aturan";

/** Siapa melihat apa: Koordinator dimensinya, Ketua semua kecuali yang ditarik, Pengarah hanya yang diteruskan Ketua (HK-01). */
export type Cakupan = { jenis: "koordinator"; dimensi: readonly number[] } | { jenis: "ketua" } | { jenis: "pengarah" };

const dasarKueri = (d: DbAtauTx, c: Cakupan) => {
  const q = d.selectFrom("rekomendasi_bupati as r").innerJoin("dimensi as m", "m.no", "r.dimensi_no").innerJoin("pengguna as p", "p.id", "r.dibuat_oleh");
  if (c.jenis === "koordinator") return q.where("r.dimensi_no", "in", c.dimensi.length ? [...c.dimensi] : [0]);
  return c.jenis === "ketua" ? q.where("r.status", "<>", "ditarik") : q.where("r.pernah_diteruskan", "=", true);
};

/** Rekomendasi periode berjalan, ditambah tahun lalu yang belum tuntas. Paling mendesak dan paling lama menunggu di atas. */
export const daftar = (d: DbAtauTx, c: Cakupan, tahun: number) =>
  dasarKueri(d, c)
    .selectAll("r")
    .select(["m.nama as dimensi_nama", "p.nama as pengirim"])
    .where((e) => e.or([e("r.periode_tahun", "=", tahun), e("r.status", "in", [...BERJALAN])]))
    .orderBy(sql`array_position(ARRAY['sangat_segera', 'segera', 'biasa'], r.urgensi)`)
    .orderBy("r.diubah_pada")
    .execute();

export const satu = (d: DbAtauTx, c: Cakupan, id: string) => dasarKueri(d, c).selectAll("r").select(["m.nama as dimensi_nama", "p.nama as pengirim"]).where("r.id", "=", id).executeTakeFirst();

export const kunci = (d: DbAtauTx, id: string) => d.selectFrom("rekomendasi_bupati").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();

export const jejak = (d: DbAtauTx, id: string) =>
  d
    .selectFrom("jejak_rekomendasi as j")
    .innerJoin("pengguna as p", "p.id", "j.pengguna_id")
    .leftJoin("berkas as b", "b.id", "j.berkas_id")
    .select(["j.waktu", "j.aksi", "j.catatan", "j.peran", "p.nama", "b.id as berkas_id", "b.nama_asli", "b.ukuran"])
    .where("j.rekomendasi_id", "=", id)
    .orderBy("j.id")
    .execute();

export const tambah = async (
  d: DbAtauTx,
  r: { periode_tahun: number; dimensi_no: number; masalah_id: string | null; isu: string; usulan: string; urgensi: Urgensi; dasar: DasarData; dibuat_oleh: string },
) => (await d.insertInto("rekomendasi_bupati").values({ ...r, dasar: JSON.stringify(r.dasar) }).returning("id").executeTakeFirstOrThrow()).id;

export const pindah = (
  d: DbAtauTx,
  id: string,
  x: { status: StatusRekomendasi; keputusan?: Keputusan; diteruskan: boolean; baruPengirim: boolean; baruKetua: boolean },
) =>
  d
    .updateTable("rekomendasi_bupati")
    .set({
      status: x.status, versi: sql<number>`versi + 1`, baru_pengirim: x.baruPengirim, baru_ketua: x.baruKetua,
      ...(x.keputusan ? { keputusan: x.keputusan } : {}), ...(x.diteruskan ? { pernah_diteruskan: true } : {}),
    })
    .where("id", "=", id)
    .execute();

export const catatJejak = (d: DbAtauTx, j: { rekomendasi_id: string; pengguna_id: string; peran: string; aksi: string; catatan: string | null; berkas_id: string | null }) =>
  d.insertInto("jejak_rekomendasi").values(j).execute();

/** Tanda kabar baru dihapus hanya untuk versi yang benar-benar dilihat. */
export const hapusTanda = (d: DbAtauTx, id: string, versi: number, kolom: "baru_pengirim" | "baru_ketua") =>
  d.updateTable("rekomendasi_bupati").set({ [kolom]: false }).where("id", "=", id).where("versi", "=", versi).where(kolom, "=", true).execute();

/** Angka merah di menu (tanpa batas tahun: yang belum tuntas tetap dihitung). */
export async function hitungPerlu(d: DbAtauTx, c: Cakupan): Promise<number> {
  const q = dasarKueri(d, c).select((e) => e.fn.countAll<string>().as("n"));
  const r = await (c.jenis === "koordinator"
    ? q.where((e) => e.or([e("r.baru_pengirim", "=", true), e("r.status", "=", "kajian")]))
    : c.jenis === "ketua"
      ? q.where((e) => e.or([e("r.baru_ketua", "=", true), e("r.status", "=", "di_ketua")]))
      : q.where("r.status", "=", "di_pengarah")
  ).executeTakeFirstOrThrow();
  return Number(r.n);
}

export const simpanBerkas = async (d: DbAtauTx, b: { nama_asli: string; tipe: string; ukuran: number; sha256: string; lokasi: string; diunggah_oleh: string }) =>
  (await d.insertInto("berkas").values(b).returning("id").executeTakeFirstOrThrow()).id;

export const lampiran = (d: DbAtauTx, berkasId: string) =>
  d
    .selectFrom("jejak_rekomendasi as j")
    .innerJoin("berkas as b", "b.id", "j.berkas_id")
    .select(["j.rekomendasi_id", "b.id", "b.nama_asli", "b.tipe", "b.lokasi"])
    .where("b.id", "=", berkasId)
    .executeTakeFirst();

export const masalahDimensi = (d: DbAtauTx, id: string) =>
  d.selectFrom("masalah").select(["id", "judul", "penyebab", "tindak_lanjut", "dimensi_no"]).where("id", "=", id).executeTakeFirst();

export const namaDimensi = (d: DbAtauTx) => d.selectFrom("dimensi").select(["no", "nama"]).orderBy("no").execute();

import "server-only";
import { sql } from "kysely";
import type { KodePeran } from "@/core/auth/peran";
import type { DbAtauTx } from "@/core/db";

export const daftarOpd = (d: DbAtauTx) =>
  d.selectFrom("opd").select(["id", "kode", "nama", "singkatan"]).where("aktif", "=", true).orderBy("nama").execute();

export const daftarDimensi = (d: DbAtauTx) => d.selectFrom("dimensi").select(["no", "nama"]).orderBy("no").execute();

export const opdAktif = (d: DbAtauTx, id: string) =>
  d.selectFrom("opd").select(["id", "nama"]).where("id", "=", id).where("aktif", "=", true).executeTakeFirst();

export const daftarAkun = (d: DbAtauTx) =>
  d
    .selectFrom("pengguna as p")
    .select((eb) => [
      "p.id", "p.username", "p.nip", "p.email", "p.nama", "p.jabatan", "p.aktif", "p.wajib_ganti_sandi", "p.terkunci_sampai",
      eb.selectFrom("sesi as s").select((e) => e.fn.max("s.dibuat_pada").as("m")).whereRef("s.pengguna_id", "=", "p.id").as("masuk_terakhir"),
    ])
    .orderBy("p.nama")
    .execute();

export const daftarPeran = (d: DbAtauTx) =>
  d.selectFrom("peran_pengguna").select(["pengguna_id", "peran", "opd_id", "dimensi_no"]).where("aktif", "=", true).orderBy("peran").orderBy("dimensi_no").execute();

/** Akun dikunci (FOR UPDATE) supaya dua perubahan bersamaan tidak saling menimpa. */
export const kunciAkun = (d: DbAtauTx, id: string) =>
  d.selectFrom("pengguna").select(["id", "username", "nama", "nip", "email", "jabatan", "aktif"]).where("id", "=", id).forUpdate().executeTakeFirst();

export async function terpakai(d: DbAtauTx, kolom: "username" | "nip" | "email", nilai: string, kecuali?: string): Promise<boolean> {
  let q = d.selectFrom("pengguna").select("id").where(kolom, "=", nilai);
  if (kecuali) q = q.where("id", "!=", kecuali);
  return Boolean(await q.executeTakeFirst());
}

export async function tambahAkun(
  d: DbAtauTx,
  a: { username: string; nama: string; nip: string | null; email: string | null; jabatan: string | null; hash: string; peran: { peran: KodePeran; opdId: string | null; dimensiNo: number | null }[] },
): Promise<string> {
  const { id } = await d
    .insertInto("pengguna")
    .values({ username: a.username, nama: a.nama, nip: a.nip, email: a.email, jabatan: a.jabatan, hash_sandi: a.hash, wajib_ganti_sandi: true })
    .returning("id")
    .executeTakeFirstOrThrow();
  await d.insertInto("peran_pengguna").values(a.peran.map((p) => ({ pengguna_id: id, peran: p.peran, opd_id: p.opdId, dimensi_no: p.dimensiNo }))).execute();
  return id;
}

export const ubahAkun = (d: DbAtauTx, id: string, a: { nama: string; nip: string | null; email: string | null; jabatan: string | null }) =>
  d.updateTable("pengguna").set(a).where("id", "=", id).execute();

export const aturAktif = (d: DbAtauTx, id: string, aktif: boolean) =>
  d.updateTable("pengguna").set({ aktif, ...(aktif ? { gagal_masuk: 0, terkunci_sampai: null } : {}) }).where("id", "=", id).execute();

export const simpanSandiSementara = (d: DbAtauTx, id: string, hash: string) =>
  d
    .updateTable("pengguna")
    .set({ hash_sandi: hash, wajib_ganti_sandi: true, gagal_masuk: 0, terkunci_sampai: null, sandi_diubah_pada: sql<Date>`now()` })
    .where("id", "=", id)
    .execute();

export const adaAdminAktif = async (d: DbAtauTx) =>
  Boolean(
    await d
      .selectFrom("peran_pengguna as pp")
      .innerJoin("pengguna as p", "p.id", "pp.pengguna_id")
      .select("p.id")
      .where("pp.peran", "=", "admin")
      .where("pp.aktif", "=", true)
      .where("p.aktif", "=", true)
      .executeTakeFirst(),
  );

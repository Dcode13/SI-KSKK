import "server-only";
import { sql } from "kysely";
import type { DbAtauTx } from "@/core/db";
import type { BarisOpd } from "./urai";

/** Semua OPD beserta jumlah akun aktif dan jumlah isiannya. */
export const daftar = async (d: DbAtauTx) =>
  (
    await sql<{ id: string; kode: string; nama: string; singkatan: string | null; aktif: boolean; akun: number; isian: number }>`
      SELECT o.id, o.kode, o.nama, o.singkatan, o.aktif,
        (SELECT count(DISTINCT p.id)::int FROM peran_pengguna pp JOIN pengguna p ON p.id = pp.pengguna_id WHERE pp.opd_id = o.id AND pp.aktif AND p.aktif) AS akun,
        (SELECT count(*)::int FROM realisasi r WHERE r.opd_id = o.id) AS isian
      FROM opd o ORDER BY o.nama`.execute(d)
  ).rows;

export const kunci = (d: DbAtauTx, id: string) => d.selectFrom("opd").select(["id", "kode", "nama", "singkatan", "aktif"]).where("id", "=", id).forUpdate().executeTakeFirst();

export const kodeTerpakai = async (d: DbAtauTx) => new Set((await d.selectFrom("opd").select("kode").execute()).map((o) => o.kode));

/** Nama yang sudah ada (tanpa membedakan huruf besar), termasuk OPD nonaktif. */
export const namaTerpakai = async (d: DbAtauTx, nama: readonly string[], kecuali?: string) => {
  let q = d.selectFrom("opd").select(["nama", "aktif"]).where((e) => e(e.fn<string>("lower", ["nama"]), "in", nama.map((n) => n.toLowerCase())));
  if (kecuali) q = q.where("id", "!=", kecuali);
  return q.execute();
};

export const tambah = (d: DbAtauTx, baris: readonly BarisOpd[]) => d.insertInto("opd").values([...baris]).returning("id").execute();
export const ubah = (d: DbAtauTx, id: string, o: { nama: string; singkatan: string | null; kode: string }) => d.updateTable("opd").set(o).where("id", "=", id).execute();
export const aturAktif = (d: DbAtauTx, id: string, aktif: boolean) => d.updateTable("opd").set({ aktif }).where("id", "=", id).execute();
export const hapus = (d: DbAtauTx, id: string) => d.deleteFrom("opd").where("id", "=", id).execute();

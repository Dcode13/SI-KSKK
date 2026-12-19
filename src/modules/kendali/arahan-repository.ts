import "server-only";
import { sql } from "kysely";
import type { DbAtauTx } from "@/core/db";
import type { Penerima, StatusArahan } from "./arahan-aturan";

/** Ketua melihat semua arahan; penerima hanya yang ditujukan kepadanya. */
export type CakupanArahan = { jenis: "ketua" } | { jenis: "penerima"; penerima: Penerima; dimensi?: readonly number[]; opdId?: string };

const dasar = (d: DbAtauTx, c: CakupanArahan) => {
  const q = d.selectFrom("arahan as a").leftJoin("opd as o", "o.id", "a.opd_id").leftJoin("dimensi as m", "m.no", "a.dimensi_no");
  if (c.jenis === "ketua") return q;
  const p = q.where("a.penerima", "=", c.penerima);
  if (c.penerima === "koordinator") return p.where("a.dimensi_no", "in", c.dimensi?.length ? [...c.dimensi] : [0]);
  return c.penerima === "opd" ? p.where("a.opd_id", "=", c.opdId!) : p;
};
const kolom = ["o.nama as opd_nama", "m.nama as dimensi_nama"] as const;

/** Arahan periode berjalan, ditambah tahun lalu yang belum tuntas; tenggat terdekat di atas. */
export const daftar = (d: DbAtauTx, c: CakupanArahan, tahun: number) =>
  dasar(d, c)
    .selectAll("a")
    .select(kolom)
    .where((e) => e.or([e("a.periode_tahun", "=", tahun), e("a.status", "in", ["terbuka", "dilaporkan"])]))
    .orderBy("a.tenggat")
    .orderBy("a.dibuat_pada")
    .execute();

export const satu = (d: DbAtauTx, c: CakupanArahan, id: string) => dasar(d, c).selectAll("a").select(kolom).where("a.id", "=", id).executeTakeFirst();
export const kunci = (d: DbAtauTx, id: string) => d.selectFrom("arahan").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();

export const dariRekomendasi = (d: DbAtauTx, rekomendasiId: string) =>
  dasar(d, { jenis: "ketua" }).selectAll("a").select(kolom).where("a.rekomendasi_id", "=", rekomendasiId).where("a.status", "<>", "dibatalkan").orderBy("a.dibuat_pada").execute();

export const tambah = async (
  d: DbAtauTx,
  a: { grup_id: string; periode_tahun: number; penerima: Penerima; dimensi_no: number | null; opd_id: string | null; rekomendasi_id: string | null; judul: string; isi: string; tenggat: string; dibuat_oleh: string },
) => (await d.insertInto("arahan").values(a).returning("id").executeTakeFirstOrThrow()).id;

export const pindah = (d: DbAtauTx, id: string, status: StatusArahan, tenggat: string | null) =>
  d.updateTable("arahan").set({ status, versi: sql<number>`versi + 1`, ...(tenggat ? { tenggat } : {}) }).where("id", "=", id).execute();

export const catatJejak = (d: DbAtauTx, j: { arahan_id: string; pengguna_id: string; peran: string; aksi: string; catatan: string | null; berkas_id: string | null }) =>
  d.insertInto("jejak_arahan").values(j).execute();

export const jejak = (d: DbAtauTx, id: string) =>
  d
    .selectFrom("jejak_arahan as j")
    .innerJoin("pengguna as p", "p.id", "j.pengguna_id")
    .leftJoin("berkas as b", "b.id", "j.berkas_id")
    .select(["j.waktu", "j.aksi", "j.catatan", "j.peran", "p.nama", "b.id as berkas_id", "b.nama_asli"])
    .where("j.arahan_id", "=", id)
    .orderBy("j.id")
    .execute();

/** Angka merah: penerima = yang harus dikerjakan; Ketua = laporan yang menunggu ditutup. */
export const hitungPerlu = async (d: DbAtauTx, c: CakupanArahan) => {
  const r = await dasar(d, c)
    .where("a.status", "=", c.jenis === "ketua" ? "dilaporkan" : "terbuka")
    .select((e) => [e.fn.countAll<string>().as("n"), e.fn.min("a.tenggat").as("terdekat")])
    .executeTakeFirstOrThrow();
  return { jumlah: Number(r.n), terdekat: r.terdekat as string | null };
};

export const lampiran = (d: DbAtauTx, berkasId: string) =>
  d.selectFrom("jejak_arahan as j").innerJoin("berkas as b", "b.id", "j.berkas_id").select(["j.arahan_id", "b.id", "b.nama_asli", "b.tipe", "b.lokasi"]).where("b.id", "=", berkasId).execute();

export const daftarOpd = (d: DbAtauTx) => d.selectFrom("opd").select(["id", "nama"]).where("aktif", "=", true).orderBy("nama").execute();

/** Cakupan peran yang punya akun aktif, supaya Sekda tahu penerima mana yang belum bisa membaca. */
export const peranBerakun = (d: DbAtauTx) =>
  d
    .selectFrom("peran_pengguna as pp")
    .innerJoin("pengguna as p", "p.id", "pp.pengguna_id")
    .select(["pp.peran", "pp.opd_id", "pp.dimensi_no"])
    .where("pp.aktif", "=", true)
    .where("p.aktif", "=", true)
    .execute();

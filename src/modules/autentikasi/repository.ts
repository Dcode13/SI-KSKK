import "server-only";
import { sql } from "kysely";
import { KEBIJAKAN } from "@/core/auth/kebijakan";
import type { DbAtauTx } from "@/core/db";

/** Pengenal berisi "@" = email, 18 angka = NIP, selain itu username. Username tidak boleh memuat "@". */
export async function cariUntukMasuk(dbx: DbAtauTx, pengenal: string) {
  const p = pengenal.trim();
  return dbx
    .selectFrom("pengguna")
    .select(["id", "username", "hash_sandi", "aktif", "terkunci_sampai", "wajib_ganti_sandi"])
    .where((eb) =>
      p.includes("@")
        ? eb("email", "=", p.toLowerCase())
        : /^[0-9]{18}$/.test(p)
          ? eb("nip", "=", p)
          : eb("username", "=", p.toLowerCase()),
    )
    .executeTakeFirst();
}

/** Akun aktif beserta peran aktifnya (satu baris per peran), untuk kotak Masuk cepat. */
export const daftarAkunMasukCepat = (dbx: DbAtauTx) =>
  dbx
    .selectFrom("pengguna as p")
    .innerJoin("peran_pengguna as pp", (j) => j.onRef("pp.pengguna_id", "=", "p.id").on("pp.aktif", "=", true))
    .leftJoin("opd as o", "o.id", "pp.opd_id")
    .select(["p.username", "p.nama", "pp.peran", "pp.dimensi_no", "pp.opd_id", "o.nama as opd_nama"])
    .where("p.aktif", "=", true)
    .orderBy("p.nama")
    .orderBy("pp.dimensi_no")
    .execute();

export async function cariUsername(dbx: DbAtauTx, username: string) {
  return dbx
    .selectFrom("pengguna")
    .select(["id", "aktif", "wajib_ganti_sandi"])
    .where("username", "=", username)
    .executeTakeFirst();
}

export async function jumlahGagalDariIp(dbx: DbAtauTx, ip: string): Promise<number> {
  const r = await dbx
    .selectFrom("percobaan_masuk")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("ip", "=", ip)
    .where("berhasil", "=", false)
    .where("waktu", ">", sql<Date>`now() - make_interval(mins => ${KEBIJAKAN.jendelaIpMenit})`)
    .executeTakeFirstOrThrow();
  return Number(r.n);
}

export async function catatPercobaan(dbx: DbAtauTx, p: { pengenal: string; ip: string | null; berhasil: boolean }) {
  await dbx
    .insertInto("percobaan_masuk")
    .values({ pengenal: p.pengenal.slice(0, 60), ip: p.ip, berhasil: p.berhasil })
    .execute();
}

/** Menambah hitungan gagal; pada kegagalan ke-N akun dikunci dan hitungan direset. */
export async function tambahGagal(dbx: DbAtauTx, penggunaId: string) {
  const maks = KEBIJAKAN.maksGagalAkun;
  return dbx
    .updateTable("pengguna")
    .set({
      gagal_masuk: sql<number>`CASE WHEN gagal_masuk + 1 >= ${maks} THEN 0 ELSE gagal_masuk + 1 END`,
      terkunci_sampai: sql<Date | null>`CASE WHEN gagal_masuk + 1 >= ${maks}
        THEN now() + make_interval(mins => ${KEBIJAKAN.kunciMenit}) ELSE terkunci_sampai END`,
    })
    .where("id", "=", penggunaId)
    .returning(["terkunci_sampai"])
    .executeTakeFirst();
}

export async function resetGagal(dbx: DbAtauTx, penggunaId: string) {
  await dbx
    .updateTable("pengguna")
    .set({ gagal_masuk: 0, terkunci_sampai: null })
    .where("id", "=", penggunaId)
    .execute();
}

export async function ambilHashSandi(dbx: DbAtauTx, penggunaId: string) {
  return dbx
    .selectFrom("pengguna")
    .select(["hash_sandi", "username", "nip", "email"])
    .where("id", "=", penggunaId)
    .executeTakeFirst();
}

export async function simpanSandiBaru(dbx: DbAtauTx, penggunaId: string, hash: string) {
  await dbx
    .updateTable("pengguna")
    .set({ hash_sandi: hash, wajib_ganti_sandi: false, sandi_diubah_pada: sql<Date>`now()` })
    .where("id", "=", penggunaId)
    .execute();
}

import "server-only";
import { sql, type Expression } from "kysely";
import { jsonArrayFrom } from "kysely/helpers/postgres";
import { db, type DbAtauTx } from "@/core/db";
import { KEBIJAKAN } from "./kebijakan";
import { adalahPeran, peranAwal, type CakupanPeran, type KodePeran, type PenggunaSesi } from "./peran";
import { buatToken, hashToken } from "./token";

export interface InfoKlien {
  ip: string | null;
  userAgent: string | null;
}

/** Membuat baris sesi dan mengembalikan token mentah untuk cookie. */
export async function buatSesi(
  dbx: DbAtauTx,
  p: { penggunaId: string; peranAktif: KodePeran } & InfoKlien,
): Promise<{ token: string; sesiId: string }> {
  const token = buatToken();
  const baris = await dbx
    .insertInto("sesi")
    .values({
      pengguna_id: p.penggunaId,
      hash_token: hashToken(token),
      peran_aktif: p.peranAktif,
      kedaluwarsa_pada: sql<Date>`now() + make_interval(hours => ${KEBIJAKAN.sesiMaksJam})`,
      ip: p.ip?.slice(0, 64) ?? null,
      user_agent: p.userAgent?.slice(0, 300) ?? null,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return { token, sesiId: baris.id };
}

/** Peran aktif satu akun. Peran di OPD yang dinonaktifkan tidak berlaku; pulih sendiri bila OPD-nya diaktifkan lagi. */
function kueriCakupan(dbx: DbAtauTx, penggunaId: string | Expression<string>) {
  return dbx
    .selectFrom("peran_pengguna as pp")
    .leftJoin("opd", "opd.id", "pp.opd_id")
    .select(["pp.peran", "pp.opd_id", "opd.nama as opd_nama", "pp.dimensi_no"])
    .where("pp.pengguna_id", "=", penggunaId)
    .where("pp.aktif", "=", true)
    .where((e) => e.or([e("pp.opd_id", "is", null), e("opd.aktif", "=", true)]))
    .orderBy("pp.peran")
    .orderBy("pp.dimensi_no");
}

type BarisCakupan = { peran: CakupanPeran["peran"]; opd_id: string | null; opd_nama: string | null; dimensi_no: number | null };
const keCakupan = (r: BarisCakupan): CakupanPeran => ({ peran: r.peran, opdId: r.opd_id, opdNama: r.opd_nama, dimensiNo: r.dimensi_no });

export async function ambilCakupanPeran(dbx: DbAtauTx, penggunaId: string): Promise<CakupanPeran[]> {
  return (await kueriCakupan(dbx, penggunaId).execute()).map(keCakupan);
}

/**
 * Mengubah token cookie menjadi pengguna yang sedang masuk, atau null bila
 * sesi tidak ada, dicabut, kedaluwarsa, menganggur terlalu lama, akunnya
 * nonaktif, atau tidak lagi punya peran.
 */
export async function ambilPenggunaDariToken(token: string): Promise<PenggunaSesi | null> {
  const d = db();
  const s = await d
    .selectFrom("sesi")
    .innerJoin("pengguna", "pengguna.id", "sesi.pengguna_id")
    .select([
      "sesi.id as sesi_id",
      "sesi.peran_aktif",
      "sesi.aktif_terakhir",
      "pengguna.id",
      "pengguna.username",
      "pengguna.nip",
      "pengguna.nama",
      "pengguna.jabatan",
      "pengguna.wajib_ganti_sandi",
    ])
    // Peran diambil dalam kueri yang sama: setiap halaman memanggil ini, jadi satu perjalanan ke database lebih sedikit.
    .select((eb) => jsonArrayFrom(kueriCakupan(d, eb.ref("pengguna.id"))).as("peran"))
    .where("sesi.hash_token", "=", hashToken(token))
    .where("sesi.dicabut_pada", "is", null)
    .where("sesi.kedaluwarsa_pada", ">", sql<Date>`now()`)
    .where("sesi.aktif_terakhir", ">", sql<Date>`now() - make_interval(mins => ${KEBIJAKAN.idleMenit})`)
    .where("pengguna.aktif", "=", true)
    .executeTakeFirst();
  if (!s) return null;

  const semuaPeran = s.peran.map(keCakupan);
  // Peran aktif yang sudah dicabut Sekretariat diganti otomatis.
  const aktif =
    s.peran_aktif && adalahPeran(s.peran_aktif) && semuaPeran.some((c) => c.peran === s.peran_aktif)
      ? s.peran_aktif
      : peranAwal(semuaPeran);
  if (!aktif) return null;

  const perluSentuh = Date.now() - s.aktif_terakhir.getTime() > KEBIJAKAN.perbaruiAktifDetik * 1000;
  if (perluSentuh || aktif !== s.peran_aktif) {
    await d
      .updateTable("sesi")
      .set({ aktif_terakhir: sql<Date>`now()`, peran_aktif: aktif })
      .where("id", "=", s.sesi_id)
      .execute();
  }

  return {
    sesiId: s.sesi_id,
    id: s.id,
    username: s.username,
    nip: s.nip,
    nama: s.nama,
    jabatan: s.jabatan,
    wajibGantiSandi: s.wajib_ganti_sandi,
    peranAktif: aktif,
    semuaPeran,
  };
}

export async function cabutSesi(dbx: DbAtauTx, sesiId: string, alasan: string): Promise<void> {
  await dbx
    .updateTable("sesi")
    .set({ dicabut_pada: sql<Date>`now()`, alasan_cabut: alasan })
    .where("id", "=", sesiId)
    .where("dicabut_pada", "is", null)
    .execute();
}

/** Mencabut semua sesi akun, kecuali satu (mis. sesi yang sedang dipakai). */
export async function cabutSemuaSesi(dbx: DbAtauTx, penggunaId: string, alasan: string, kecuali?: string) {
  let q = dbx
    .updateTable("sesi")
    .set({ dicabut_pada: sql<Date>`now()`, alasan_cabut: alasan })
    .where("pengguna_id", "=", penggunaId)
    .where("dicabut_pada", "is", null);
  if (kecuali) q = q.where("id", "!=", kecuali);
  await q.execute();
}

export async function gantiPeranAktif(dbx: DbAtauTx, sesiId: string, peran: KodePeran): Promise<void> {
  await dbx.updateTable("sesi").set({ peran_aktif: peran }).where("id", "=", sesiId).execute();
}

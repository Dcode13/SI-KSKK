import "server-only";
import { sql } from "kysely";
import type { DbAtauTx, JenisBatasDb, PelaksanaLangkah } from "@/core/db";
import type { AturanBatas } from "./aturan-batas";
import type { LangkahBaca, SubbabBaca } from "./baca-instrumen";

// ---------- katalog ----------

export function cariVersiDenganSha(dbx: DbAtauTx, sha: string) {
  return dbx.selectFrom("katalog_versi").select(["id", "nama"]).where("berkas_sha256", "=", sha).executeTakeFirst();
}

export function ambilVersi(dbx: DbAtauTx, id: string) {
  return dbx.selectFrom("katalog_versi").selectAll().where("id", "=", id).executeTakeFirst();
}

export async function simpanVersiBaru(
  dbx: DbAtauTx,
  v: { nama: string; dasarHukum: string | null; berkasNama: string; sha: string; olehId: string },
  subbab: readonly SubbabBaca[],
  langkah: readonly LangkahBaca[],
): Promise<string> {
  const { id } = await dbx
    .insertInto("katalog_versi")
    .values({ nama: v.nama, dasar_hukum: v.dasarHukum, berkas_nama: v.berkasNama, berkas_sha256: v.sha, diimpor_oleh: v.olehId })
    .returning("id")
    .executeTakeFirstOrThrow();

  const idSubbab = new Map<string, string>();
  if (subbab.length) {
    const rows = await dbx
      .insertInto("katalog_subbab")
      .values(subbab.map((s) => ({ versi_id: id, dimensi_no: s.dimensiNo, urutan: s.urutan, kode: s.kode, judul: s.judul })))
      .returning(["id", "dimensi_no", "urutan"])
      .execute();
    for (const r of rows) idSubbab.set(`${r.dimensi_no}:${r.urutan}`, r.id);
  }

  // Dikirim bertahap supaya jumlah parameter per query tetap kecil.
  for (let i = 0; i < langkah.length; i += 200) {
    await dbx
      .insertInto("katalog_langkah")
      .values(
        langkah.slice(i, i + 200).map((l) => ({
          versi_id: id,
          subbab_id: idSubbab.get(`${l.dimensiNo}:${l.subbabUrutan}`)!,
          dimensi_no: l.dimensiNo,
          urutan: l.urutan,
          no_asli: l.noAsli,
          langkah: l.langkah,
          variabel: l.variabel,
          sumber_bukti: l.sumberBukti,
          batas_teks: l.batasTeks,
          target_ketepatan: l.targetKetepatan,
          jenis_batas: l.aturan.jenis,
          aturan_batas: JSON.stringify(l.aturan),
        })),
      )
      .execute();
  }
  return id;
}

export async function arsipkanVersiBerlaku(dbx: DbAtauTx) {
  await dbx.updateTable("katalog_versi").set({ status: "arsip" }).where("status", "=", "berlaku").execute();
}

export async function tetapkanVersiBerlaku(dbx: DbAtauTx, id: string) {
  await dbx.updateTable("katalog_versi").set({ status: "berlaku", ditetapkan_pada: sql<Date>`now()` }).where("id", "=", id).execute();
}

export async function hapusVersi(dbx: DbAtauTx, id: string) {
  await dbx.deleteFrom("katalog_versi").where("id", "=", id).execute();
}

/** Apakah versi dipakai periode yang belum ditutup (persiapan atau berjalan). */
export async function dipakaiPeriodeAktif(dbx: DbAtauTx, versiId: string): Promise<boolean> {
  const r = await dbx.selectFrom("periode").select("tahun").where("katalog_versi_id", "=", versiId).where("status", "in", ["persiapan", "berjalan"]).executeTakeFirst();
  return Boolean(r);
}

export function versiBerlaku(dbx: DbAtauTx) {
  return dbx.selectFrom("katalog_versi").select(["id", "nama"]).where("status", "=", "berlaku").executeTakeFirst();
}

export function daftarVersi(dbx: DbAtauTx) {
  return dbx
    .selectFrom("katalog_versi as v")
    .leftJoin("pengguna as p", "p.id", "v.diimpor_oleh")
    .select((eb) => [
      "v.id", "v.nama", "v.dasar_hukum", "v.berkas_nama", "v.status", "v.dibuat_pada", "v.ditetapkan_pada",
      "p.nama as pengimpor",
      eb.selectFrom("katalog_langkah as l").whereRef("l.versi_id", "=", "v.id").select((e) => e.fn.countAll<string>().as("n")).as("jumlah_langkah"),
      eb.selectFrom("periode as pr").whereRef("pr.katalog_versi_id", "=", "v.id").select((e) => e.fn.countAll<string>().as("n")).as("jumlah_periode"),
      eb.selectFrom("periode as pa").whereRef("pa.katalog_versi_id", "=", "v.id").where("pa.status", "in", ["persiapan", "berjalan"]).select((e) => e.fn.countAll<string>().as("n")).as("periode_aktif"),
      eb.selectFrom("katalog_langkah as l2").whereRef("l2.versi_id", "=", "v.id").where("l2.pelaksana", "=", "belum_ditentukan").select((e) => e.fn.countAll<string>().as("n")).as("pelaksana_belum"),
    ])
    .orderBy("v.dibuat_pada", "desc")
    .execute();
}

export function rekapJenisPerDimensi(dbx: DbAtauTx, versiId: string) {
  return dbx
    .selectFrom("katalog_langkah")
    .select(["dimensi_no", "jenis_batas", (eb) => eb.fn.countAll<string>().as("n")])
    .where("versi_id", "=", versiId)
    .groupBy(["dimensi_no", "jenis_batas"])
    .execute();
}

export function subbabVersi(dbx: DbAtauTx, versiId: string) {
  return dbx.selectFrom("katalog_subbab").selectAll().where("versi_id", "=", versiId).orderBy("dimensi_no").orderBy("urutan").execute();
}

export async function langkahVersi(dbx: DbAtauTx, versiId: string, dimensiNo?: number) {
  let q = dbx
    .selectFrom("katalog_langkah")
    .select(["id", "subbab_id", "dimensi_no", "urutan", "no_asli", "langkah", "variabel", "sumber_bukti", "batas_teks", "target_ketepatan", "jenis_batas", "aturan_batas", "pelaksana"])
    .where("versi_id", "=", versiId);
  if (dimensiNo) q = q.where("dimensi_no", "=", dimensiNo);
  const rows = await q.orderBy("dimensi_no").orderBy("urutan").execute();
  return rows.map((r) => ({ ...r, jenis_batas: r.jenis_batas as JenisBatasDb, aturan_batas: r.aturan_batas as AturanBatas, pelaksana: r.pelaksana as PelaksanaLangkah }));
}

/** Peta langkah → OPD pelaksana untuk satu versi (hanya langkah 'opd_tertentu' yang punya baris). */
export async function petaOpdLangkah(dbx: DbAtauTx, versiId: string): Promise<Map<string, string[]>> {
  const rows = await dbx
    .selectFrom("katalog_langkah_opd as lo")
    .innerJoin("katalog_langkah as l", "l.id", "lo.langkah_id")
    .select(["lo.langkah_id", "lo.opd_id"])
    .where("l.versi_id", "=", versiId)
    .execute();
  const m = new Map<string, string[]>();
  for (const r of rows) m.set(r.langkah_id, [...(m.get(r.langkah_id) ?? []), r.opd_id]);
  return m;
}

export async function ubahPelaksana(dbx: DbAtauTx, langkahId: string, pelaksana: PelaksanaLangkah, opdIds: readonly string[]) {
  await dbx.updateTable("katalog_langkah").set({ pelaksana }).where("id", "=", langkahId).execute();
  // Trigger menghapus pemetaan bila bukan opd_tertentu; untuk opd_tertentu ganti seluruhnya.
  if (pelaksana === "opd_tertentu") {
    await dbx.deleteFrom("katalog_langkah_opd").where("langkah_id", "=", langkahId).execute();
    if (opdIds.length) {
      await dbx.insertInto("katalog_langkah_opd").values(opdIds.map((opd_id) => ({ langkah_id: langkahId, opd_id }))).execute();
    }
  }
}

// ---------- periode ----------

export function daftarPeriode(dbx: DbAtauTx) {
  return dbx
    .selectFrom("periode as p")
    .leftJoin("katalog_versi as v", "v.id", "p.katalog_versi_id")
    .select(["p.tahun", "p.status", "p.catatan", "p.katalog_versi_id", "v.nama as katalog_nama", "v.status as katalog_status"])
    .orderBy("p.tahun", "desc")
    .execute();
}

export function ambilPeriode(dbx: DbAtauTx, tahun: number) {
  return dbx.selectFrom("periode").selectAll().where("tahun", "=", tahun).executeTakeFirst();
}

export async function simpanPeriode(dbx: DbAtauTx, tahun: number, katalogVersiId: string | null) {
  await dbx.insertInto("periode").values({ tahun, katalog_versi_id: katalogVersiId }).execute();
}

export async function ubahPeriode(dbx: DbAtauTx, tahun: number, set: { status?: "persiapan" | "berjalan" | "ditutup"; katalog_versi_id?: string | null }) {
  await dbx.updateTable("periode").set(set).where("tahun", "=", tahun).execute();
}

/**
 * Mengganti tahun periode. Data di bawahnya ikut lewat ON UPDATE CASCADE; tanda transaksi
 * kskk.ubah_tahun membuka kunci data final khusus untuk perubahan tahun ini (migrasi 0020).
 * Wajib dipanggil di dalam transaksi supaya tanda itu tidak bocor ke query lain.
 */
export async function pindahTahunPeriode(dbx: DbAtauTx, lama: number, baru: number) {
  await sql`SELECT set_config('kskk.ubah_tahun', ${`${lama}:${baru}`}, true)`.execute(dbx);
  await dbx.updateTable("periode").set({ tahun: baru }).where("tahun", "=", lama).execute();
}

export function periodeBerjalanDenganKatalog(dbx: DbAtauTx) {
  return dbx
    .selectFrom("periode as p")
    .innerJoin("katalog_versi as v", "v.id", "p.katalog_versi_id")
    .select(["p.tahun", "v.id as versi_id", "v.nama as katalog_nama"])
    .where("p.status", "=", "berjalan")
    .executeTakeFirst();
}

export function periodeBerjalan(dbx: DbAtauTx) {
  return dbx.selectFrom("periode").select("tahun").where("status", "=", "berjalan").executeTakeFirst();
}

// ---------- peristiwa ----------

export function daftarPeristiwa(dbx: DbAtauTx) {
  return dbx
    .selectFrom("peristiwa as e")
    .leftJoin("pengguna as p", "p.id", "e.dicatat_oleh")
    .select(["e.id", "e.kunci", "e.tanggal", "e.catatan", "e.dibuat_pada", "p.nama as dicatat_oleh_nama"])
    .orderBy("e.kunci")
    .orderBy("e.tanggal")
    .execute();
}

export async function simpanPeristiwa(dbx: DbAtauTx, e: { kunci: string; tanggal: string; catatan: string | null; olehId: string }) {
  const r = await dbx
    .insertInto("peristiwa")
    .values({ kunci: e.kunci, tanggal: e.tanggal, catatan: e.catatan, dicatat_oleh: e.olehId })
    .onConflict((oc) => oc.columns(["kunci", "tanggal"]).doNothing())
    .returning("id")
    .executeTakeFirst();
  return r?.id ?? null;
}

export function hapusPeristiwa(dbx: DbAtauTx, id: string) {
  return dbx.deleteFrom("peristiwa").where("id", "=", id).returning(["kunci", "tanggal"]).executeTakeFirst();
}

// ---------- referensi ----------

export function daftarDimensi(dbx: DbAtauTx) {
  return dbx.selectFrom("dimensi").select(["no", "nama", "koordinator", "aktif"]).orderBy("no").execute();
}

export function daftarOpd(dbx: DbAtauTx) {
  return dbx.selectFrom("opd").select(["id", "kode", "nama", "singkatan", "aktif"]).orderBy("nama").execute();
}

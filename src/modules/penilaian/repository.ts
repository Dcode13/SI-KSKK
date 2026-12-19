import "server-only";
import { sql } from "kysely";
import type { DbAtauTx, StatusRealisasiDb } from "@/core/db";

/** Kunci isian: tepat satu dari langkahId (langkah Instrumen) atau kegiatanId (kegiatan khusus OPD) terisi. */
export interface KunciDb {
  periodeTahun: number;
  opdId: string;
  langkahId: string | null;
  kegiatanId: string | null;
  kejadian: number;
}

export function ambilRealisasiUntukUbah(tx: DbAtauTx, k: KunciDb) {
  let q = tx
    .selectFrom("realisasi")
    .selectAll()
    .where("periode_tahun", "=", k.periodeTahun)
    .where("opd_id", "=", k.opdId)
    .where("kejadian", "=", k.kejadian);
  q = k.langkahId ? q.where("langkah_id", "=", k.langkahId) : q.where("kegiatan_id", "=", k.kegiatanId!);
  return q.forUpdate().executeTakeFirst();
}

/** Buat baris draf bila belum ada (aman dari balapan lewat ON CONFLICT), lalu kunci barisnya. */
export async function pastikanRealisasi(tx: DbAtauTx, k: KunciDb, olehId: string) {
  await tx
    .insertInto("realisasi")
    .values({ periode_tahun: k.periodeTahun, opd_id: k.opdId, langkah_id: k.langkahId, kegiatan_id: k.langkahId ? null : k.kegiatanId, kejadian: k.kejadian, diubah_oleh: olehId })
    .onConflict((oc) => oc.doNothing())
    .execute();
  return (await ambilRealisasiUntukUbah(tx, k))!;
}

export async function ubahIsian(
  tx: DbAtauTx,
  id: string,
  isi: { tgl_realisasi: string | null; tautan: string | null; keterangan: string | null; diubah_oleh: string },
) {
  await tx.updateTable("realisasi").set(isi).where("id", "=", id).execute();
}

export async function ubahStatus(tx: DbAtauTx, id: string, status: StatusRealisasiDb, olehId: string, ajukan: boolean) {
  await tx
    .updateTable("realisasi")
    .set({
      status,
      diubah_oleh: olehId,
      diajukan_oleh: ajukan ? olehId : null,
      diajukan_pada: ajukan ? sql<Date>`now()` : null,
    })
    .where("id", "=", id)
    .execute();
}

export async function jumlahBukti(tx: DbAtauTx, realisasiId: string): Promise<number> {
  const r = await tx.selectFrom("realisasi_bukti").select((e) => e.fn.countAll<string>().as("n")).where("realisasi_id", "=", realisasiId).executeTakeFirstOrThrow();
  return Number(r.n);
}

export async function simpanBerkas(tx: DbAtauTx, b: { nama: string; tipe: string; ukuran: number; sha256: string; lokasi: string; olehId: string }) {
  const r = await tx
    .insertInto("berkas")
    .values({ nama_asli: b.nama, tipe: b.tipe, ukuran: b.ukuran, sha256: b.sha256, lokasi: b.lokasi, diunggah_oleh: b.olehId })
    .returning("id")
    .executeTakeFirstOrThrow();
  return r.id;
}

export async function pasangBukti(tx: DbAtauTx, realisasiId: string, slot: number, berkasId: string) {
  await tx
    .insertInto("realisasi_bukti")
    .values({ realisasi_id: realisasiId, slot, berkas_id: berkasId })
    .onConflict((oc) => oc.columns(["realisasi_id", "slot"]).doUpdateSet({ berkas_id: berkasId }))
    .execute();
}

export async function lepasBukti(tx: DbAtauTx, realisasiId: string, slot: number): Promise<boolean> {
  const r = await tx.deleteFrom("realisasi_bukti").where("realisasi_id", "=", realisasiId).where("slot", "=", slot).executeTakeFirst();
  return Number(r.numDeletedRows) > 0;
}

export async function catatRiwayat(tx: DbAtauTx, r: { realisasiId: string; penggunaId: string; peran: string; aksi: string; catatan?: string | null }) {
  await tx
    .insertInto("riwayat_realisasi")
    .values({ realisasi_id: r.realisasiId, pengguna_id: r.penggunaId, peran: r.peran, aksi: r.aksi, catatan: r.catatan ?? null })
    .execute();
}

/** Semua isian OPD dalam satu periode, beserta bukti dan riwayat singkat. */
export async function realisasiOpd(dbx: DbAtauTx, periodeTahun: number, opdIds: readonly string[]) {
  if (!opdIds.length) return { realisasi: [], bukti: [], riwayat: [] };
  const realisasi = await dbx
    .selectFrom("realisasi as r")
    .leftJoin("pengguna as p", "p.id", "r.diajukan_oleh")
    .select(["r.id", "r.opd_id", "r.langkah_id", "r.kegiatan_id", "r.kejadian", "r.status", "r.tgl_realisasi", "r.tautan", "r.keterangan", "r.diajukan_pada", "r.catatan_kembali", "r.skor_kecepatan", "r.ketepatan_akhir", "r.nilai_langkah", "r.dinilai", "p.nama as diajukan_oleh_nama"])
    .where("r.periode_tahun", "=", periodeTahun)
    .where("r.opd_id", "in", opdIds)
    .execute();
  const ids = realisasi.map((r) => r.id);
  if (!ids.length) return { realisasi, bukti: [], riwayat: [] };
  const [bukti, riwayat] = await Promise.all([
    dbx
      .selectFrom("realisasi_bukti as rb")
      .innerJoin("berkas as b", "b.id", "rb.berkas_id")
      .select(["rb.realisasi_id", "rb.slot", "b.id as berkas_id", "b.nama_asli", "b.tipe", "b.ukuran"])
      .where("rb.realisasi_id", "in", ids)
      .execute(),
    dbx
      .selectFrom("riwayat_realisasi as h")
      .leftJoin("pengguna as p", "p.id", "h.pengguna_id")
      .select(["h.realisasi_id", "h.waktu", "h.aksi", "h.catatan", "h.peran", "p.nama"])
      .where("h.realisasi_id", "in", ids)
      .orderBy("h.waktu", "desc")
      .execute(),
  ]);
  return { realisasi, bukti, riwayat };
}

/** Pemilik berkas (untuk cek hak unduh): OPD dan dimensi langkah tempat berkas dipasang. */
export function pemilikBerkas(dbx: DbAtauTx, berkasId: string) {
  return dbx
    .selectFrom("berkas as b")
    .leftJoin("realisasi_bukti as rb", "rb.berkas_id", "b.id")
    .leftJoin("realisasi as r", "r.id", "rb.realisasi_id")
    .leftJoin("katalog_langkah as l", "l.id", "r.langkah_id")
    .leftJoin("kegiatan_khusus as kk", "kk.id", "r.kegiatan_id")
    .select((e) => ["b.id", "b.nama_asli", "b.tipe", "b.ukuran", "b.lokasi", "b.diunggah_oleh", "r.opd_id", e.fn.coalesce("l.dimensi_no", "kk.dimensi_no").as("dimensi_no")])
    .where("b.id", "=", berkasId)
    .execute();
}

// ---------- pemeriksaan berkas ----------

/** Isian satu periode untuk antrean pemeriksaan (tanpa draf), beserta OPD dan jumlah bukti. Tampilan langkah disusun pemanggil. */
export function antreanPemeriksaan(dbx: DbAtauTx, periodeTahun: number) {
  return dbx
    .selectFrom("realisasi as r")
    .innerJoin("opd as o", "o.id", "r.opd_id")
    .leftJoin("pengguna as pa", "pa.id", "r.diajukan_oleh")
    .select((e) => [
      "r.id", "r.opd_id", "r.langkah_id", "r.kegiatan_id", "r.kejadian", "r.status", "r.tgl_realisasi", "r.diajukan_pada", "r.diperiksa_pada",
      "r.usulan_ketepatan", "r.catatan_kembali", "r.catatan_sekretaris", "r.nilai_langkah", "r.ketepatan_akhir", "r.dinilai",
      "o.nama as opd_nama", "o.singkatan as opd_singkatan",
      "pa.nama as diajukan_oleh_nama",
      e.selectFrom("realisasi_bukti as rb").select((x) => x.fn.countAll<string>().as("n")).whereRef("rb.realisasi_id", "=", "r.id").as("jumlah_bukti"),
    ])
    .where("r.periode_tahun", "=", periodeTahun)
    .where("r.status", "<>", "draf")
    .orderBy("r.diajukan_pada", "asc")
    .execute();
}

/** Satu isian untuk halaman periksa, atau undefined. Tampilan langkah disusun pemanggil. */
export function realisasiUntukPeriksa(dbx: DbAtauTx, id: string) {
  return dbx
    .selectFrom("realisasi as r")
    .innerJoin("opd as o", "o.id", "r.opd_id")
    .leftJoin("pengguna as pa", "pa.id", "r.diajukan_oleh")
    .leftJoin("pengguna as pp", "pp.id", "r.diperiksa_oleh")
    .leftJoin("pengguna as pt", "pt.id", "r.ditetapkan_oleh")
    .select([
      "r.id", "r.periode_tahun", "r.opd_id", "r.langkah_id", "r.kegiatan_id", "r.kejadian", "r.status", "r.tgl_realisasi", "r.tautan", "r.keterangan",
      "r.diajukan_pada", "r.usulan_ketepatan", "r.catatan_periksa", "r.diperiksa_pada", "r.catatan_kembali",
      "r.catatan_sekretaris", "r.skor_kecepatan", "r.ketepatan_akhir", "r.nilai_langkah", "r.dinilai", "r.catatan_penetapan", "r.ditetapkan_pada",
      "o.nama as opd_nama",
      "pa.nama as diajukan_oleh_nama", "pp.nama as diperiksa_oleh_nama", "pt.nama as ditetapkan_oleh_nama",
    ])
    .where("r.id", "=", id)
    .executeTakeFirst();
}

export function buktiRealisasi(dbx: DbAtauTx, realisasiId: string) {
  return dbx
    .selectFrom("realisasi_bukti as rb")
    .innerJoin("berkas as b", "b.id", "rb.berkas_id")
    .select(["rb.slot", "b.id as berkas_id", "b.nama_asli", "b.tipe", "b.ukuran", "b.dibuat_pada"])
    .where("rb.realisasi_id", "=", realisasiId)
    .orderBy("rb.slot")
    .execute();
}

export function riwayatRealisasi(dbx: DbAtauTx, realisasiId: string) {
  return dbx
    .selectFrom("riwayat_realisasi as h")
    .leftJoin("pengguna as p", "p.id", "h.pengguna_id")
    .select(["h.waktu", "h.aksi", "h.catatan", "h.peran", "p.nama"])
    .where("h.realisasi_id", "=", realisasiId)
    .orderBy("h.waktu", "desc")
    .orderBy("h.id", "desc")
    .execute();
}

export function kunciRealisasi(tx: DbAtauTx, id: string) {
  return tx.selectFrom("realisasi").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();
}

export async function teruskanKeSekretaris(tx: DbAtauTx, id: string, isi: { ketepatan: number; catatan: string | null; olehId: string }) {
  await tx
    .updateTable("realisasi")
    .set({ status: "diperiksa", usulan_ketepatan: isi.ketepatan, catatan_periksa: isi.catatan, diperiksa_oleh: isi.olehId, diperiksa_pada: sql<Date>`now()`, diubah_oleh: isi.olehId, catatan_sekretaris: null })
    .where("id", "=", id)
    .execute();
}

export async function kembalikanKeOpd(tx: DbAtauTx, id: string, isi: { catatan: string; olehId: string }) {
  await tx
    .updateTable("realisasi")
    .set({ status: "dikembalikan", catatan_kembali: isi.catatan, usulan_ketepatan: null, catatan_periksa: null, diperiksa_oleh: isi.olehId, diperiksa_pada: sql<Date>`now()`, diubah_oleh: isi.olehId })
    .where("id", "=", id)
    .execute();
}

// ---------- penetapan nilai (Sekretaris) ----------

export async function tetapkanNilai(
  tx: DbAtauTx,
  id: string,
  isi: { skorKecepatan: number | null; ketepatan: number; nilai: number; dinilai: boolean; catatan: string | null; olehId: string },
) {
  await tx
    .updateTable("realisasi")
    .set({
      status: "terverifikasi", skor_kecepatan: isi.skorKecepatan, ketepatan_akhir: isi.ketepatan, nilai_langkah: isi.nilai, dinilai: isi.dinilai,
      catatan_penetapan: isi.catatan, ditetapkan_oleh: isi.olehId, ditetapkan_pada: sql<Date>`now()`, diubah_oleh: isi.olehId,
    })
    .where("id", "=", id)
    .execute();
}

/** ST-07: kembali ke antrean Sekretariat (status diajukan) dengan catatan Sekretaris. */
export async function kembalikanKeSekretariat(tx: DbAtauTx, id: string, isi: { catatan: string; olehId: string }) {
  await tx.updateTable("realisasi").set({ status: "diajukan", catatan_sekretaris: isi.catatan, diubah_oleh: isi.olehId }).where("id", "=", id).execute();
}

export function daftarOpdAktif(dbx: DbAtauTx) {
  return dbx.selectFrom("opd").select(["id", "nama", "singkatan"]).where("aktif", "=", true).orderBy("nama").execute();
}

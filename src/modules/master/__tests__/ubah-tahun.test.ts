// Tes integrasi "Ubah tahun" periode (migrasi 0020) terhadap PostgreSQL sungguhan (database *_test).
// Berkas tersendiri karena data final yang dibuat di sini tidak bisa dihapus (trigger kunci),
// sehingga tidak boleh berbagi database dengan tes katalog yang mengosongkan periode tiap tes.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { sql } from "kysely";
import { lewatiTanpaDb, siapkanDbUji } from "../../../../tests/helpers/db";
import { berkasInstrumenUji } from "../../../../tests/helpers/instrumen";
import { AksesDitolak } from "@/core/auth/galat";
import type { PenggunaSesi } from "@/core/auth/peran";
import type { Db } from "@/core/db";
import { buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog, tutupPeriode, ubahTahunPeriode } from "../service";

const klien = { ip: "10.0.0.3", userAgent: "tes" };

describe("ubah tahun periode (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let sek: PenggunaSesi;
  let opdId: string;
  let langkahId: string;
  const ids = { realisasi: "", kegiatan: "", rekomendasi: "" };

  const jumlah = async (tabel: "realisasi" | "kegiatan_khusus" | "rincian_tahapan" | "rekomendasi_langkah", tahun: number) =>
    Number((await d.selectFrom(tabel).select((e) => e.fn.countAll<string>().as("n")).where("periode_tahun", "=", tahun).executeTakeFirstOrThrow()).n);

  before(async () => {
    d = await siapkanDbUji();
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", "sekretariat").executeTakeFirstOrThrow();
    sek = {
      sesiId: "00000000-0000-0000-0000-000000000000", id: p.id, username: p.username, nip: p.nip, nama: p.nama, jabatan: p.jabatan,
      wajibGantiSandi: false, peranAktif: "sekretariat", semuaPeran: [{ peran: "sekretariat", opdId: null, opdNama: null, dimensiNo: null }],
    };

    const k = await imporKatalog(sek, { nama: "Instrumen uji", dasarHukum: null, berkasNama: "instrumen-ut.xlsx", data: await berkasInstrumenUji("ut") }, klien);
    assert.ok(k.ok);
    assert.ok((await tetapkanKatalog(sek, k.versiId, klien)).ok);
    assert.ok((await buatPeriode(sek, 2027, klien)).ok);
    assert.ok((await mulaiPeriode(sek, 2027, klien)).ok);

    opdId = (await d.selectFrom("opd").select("id").where("kode", "=", "bappeda").executeTakeFirstOrThrow()).id;
    langkahId = (await d.selectFrom("katalog_langkah").select("id").where("versi_id", "=", k.versiId).orderBy("dimensi_no").orderBy("urutan").executeTakeFirstOrThrow()).id;
    const kini = new Date();

    // Data final: kegiatan khusus disahkan, isian terverifikasi, rekomendasi (hanya-tambah).
    ids.kegiatan = (await d.insertInto("kegiatan_khusus").values({
      periode_tahun: 2027, opd_id: opdId, dimensi_no: 1, langkah: "Kegiatan khusus uji", batas: "2027-03-31", target_ketepatan: "Dokumen",
      status: "disahkan", dibuat_oleh: sek.id, diputuskan_oleh: sek.id, diputuskan_pada: kini,
    }).returning("id").executeTakeFirstOrThrow()).id;
    ids.realisasi = (await d.insertInto("realisasi").values({
      periode_tahun: 2027, opd_id: opdId, langkah_id: langkahId, kegiatan_id: null, status: "terverifikasi", tgl_realisasi: "2027-02-10",
      diajukan_oleh: sek.id, diajukan_pada: kini, usulan_ketepatan: 100, diperiksa_oleh: sek.id, diperiksa_pada: kini, ketepatan_akhir: 100, nilai_langkah: 100, dinilai: true, ditetapkan_oleh: sek.id, ditetapkan_pada: kini,
    }).returning("id").executeTakeFirstOrThrow()).id;
    ids.rekomendasi = (await d.insertInto("rekomendasi_langkah").values({
      periode_tahun: 2027, opd_id: opdId, dimensi_no: 1, langkah_id: langkahId, isi: "Lengkapi dokumen pendukung.", dibuat_oleh: sek.id,
    }).returning("id").executeTakeFirstOrThrow()).id;
    await d.insertInto("rincian_tahapan").values({ periode_tahun: 2027, opd_id: opdId, langkah_id: langkahId, urutan: 1, uraian: "Rapat", tanggal: "2027-01-20", dibuat_oleh: sek.id }).execute();
  });
  after(async () => {
    await d?.destroy();
  });

  test("tanpa layanan, data final menolak ikut pindah tahun", async () => {
    await assert.rejects(d.updateTable("periode").set({ tahun: 2026 }).where("tahun", "=", 2027).execute(), /terverifikasi dan final|terkunci|hanya boleh ditambah/);
    assert.ok(await d.selectFrom("periode").select("tahun").where("tahun", "=", 2027).executeTakeFirst());
  });

  test("ditolak: peran lain, tahun sama, tahun tujuan sudah ada, periode tidak ada", async () => {
    for (const peran of ["sekretaris", "ketua", "operator"] as const) {
      await assert.rejects(ubahTahunPeriode({ ...sek, peranAktif: peran }, 2027, 2026, klien), AksesDitolak);
    }
    assert.equal((await ubahTahunPeriode(sek, 2027, 2027, klien)).ok, false);
    assert.ok((await buatPeriode(sek, 2028, klien)).ok);
    const ada = await ubahTahunPeriode(sek, 2027, 2028, klien);
    assert.match(!ada.ok ? ada.pesan : "", /Periode 2028 sudah ada/);
    assert.equal((await ubahTahunPeriode(sek, 2031, 2032, klien)).ok, false);
    assert.equal(await jumlah("realisasi", 2027), 1);
  });

  test("2027 → 2026: periode dan seluruh datanya pindah, isi dan kunci tetap", async () => {
    const r = await ubahTahunPeriode(sek, 2027, 2026, klien);
    assert.ok(r.ok, !r.ok ? r.pesan : "");

    const p = await d.selectFrom("periode").selectAll().where("tahun", "in", [2026, 2027]).execute();
    assert.deepEqual(p.map((x) => [x.tahun, x.status]), [[2026, "berjalan"]]);
    assert.ok(p[0]!.katalog_versi_id);
    for (const tabel of ["realisasi", "kegiatan_khusus", "rincian_tahapan", "rekomendasi_langkah"] as const) {
      assert.equal(await jumlah(tabel, 2026), 1, tabel);
      assert.equal(await jumlah(tabel, 2027), 0, tabel);
    }

    // Isi tidak berubah: tanggal yang diisi tetap, nilai beku tetap.
    const kk = await d.selectFrom("kegiatan_khusus").select(["status", "batas"]).where("id", "=", ids.kegiatan).executeTakeFirstOrThrow();
    assert.deepEqual(kk, { status: "disahkan", batas: "2027-03-31" });
    const re = await d.selectFrom("realisasi").select(["status", "tgl_realisasi", "nilai_langkah"]).where("id", "=", ids.realisasi).executeTakeFirstOrThrow();
    assert.deepEqual(re, { status: "terverifikasi", tgl_realisasi: "2027-02-10", nilai_langkah: "100.00" });

    const audit = await d.selectFrom("log_audit").select(["aksi", "entitas_id", "data_lama", "data_baru"]).where("aksi", "=", "master.ubah-tahun-periode").execute();
    assert.equal(audit.length, 1);
    assert.equal(audit[0]!.entitas_id, "2026");
    assert.deepEqual([audit[0]!.data_lama, audit[0]!.data_baru], [{ tahun: 2027 }, { tahun: 2026 }]);

    // Kunci tetap berlaku untuk perubahan lain.
    await assert.rejects(d.updateTable("realisasi").set({ keterangan: "ubah" }).where("id", "=", ids.realisasi).execute(), /final/);
    await assert.rejects(d.deleteFrom("realisasi").where("id", "=", ids.realisasi).execute(), /final/);
    await assert.rejects(d.updateTable("kegiatan_khusus").set({ batas: "2026-03-31" }).where("id", "=", ids.kegiatan).execute(), /terkunci/);
    await assert.rejects(d.deleteFrom("kegiatan_khusus").where("id", "=", ids.kegiatan).execute(), /terkunci/);
    await assert.rejects(d.deleteFrom("rekomendasi_langkah").where("id", "=", ids.rekomendasi).execute(), /hanya boleh ditambah/);
    // Tanda transaksi pun tidak membuka perubahan selain tahun, atau tahun yang tidak sesuai tanda.
    await assert.rejects(
      d.transaction().execute(async (tx) => {
        await sql`SELECT set_config('kskk.ubah_tahun', '2026:2028', true)`.execute(tx);
        await tx.updateTable("realisasi").set({ periode_tahun: 2028, keterangan: "ubah" }).where("id", "=", ids.realisasi).execute();
      }),
      /final/,
    );
    await assert.rejects(
      d.transaction().execute(async (tx) => {
        await sql`SELECT set_config('kskk.ubah_tahun', '2026:2025', true)`.execute(tx);
        await tx.updateTable("rekomendasi_langkah").set({ periode_tahun: 2028 }).where("id", "=", ids.rekomendasi).execute();
      }),
      /hanya boleh ditambah/,
    );
  });

  test("periode yang sudah ditutup tidak bisa diubah tahunnya", async () => {
    assert.ok((await tutupPeriode(sek, 2026, klien)).ok);
    const r = await ubahTahunPeriode(sek, 2026, 2025, klien);
    assert.match(!r.ok ? r.pesan : "", /sudah ditutup/);
  });
});

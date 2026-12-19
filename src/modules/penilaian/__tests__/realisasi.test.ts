// Tes integrasi isian realisasi OPD terhadap PostgreSQL sungguhan (database *_test).
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { sql } from "kysely";
import { lewatiTanpaDb, siapkanDbUji } from "../../../../tests/helpers/db";
import { berkasInstrumenUji } from "../../../../tests/helpers/instrumen";
import { AksesDitolak } from "@/core/auth/galat";
import type { CakupanPeran, KodePeran, PenggunaSesi } from "@/core/auth/peran";
import type { Db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { aturPelaksana, buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog } from "@/modules/master/service";
import { berkasUntukDiunduh } from "../queries";
import { hapusBukti, simpanIsian, tanggalTerlalu, tarikPengajuan, unggahBukti } from "../service";

const klien = { ip: "10.0.0.3", userAgent: "tes" };
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46]);
const EXE = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]);

describe("isian realisasi OPD (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
  let sekretariat: PenggunaSesi;
  let operatorDkp: PenggunaSesi;
  let dkp: string;
  let bappeda: string;
  let renja25: string; // tanggal_ta, 1 butir bukti
  let renja26: string;
  let lkpd8: string; // dimensi 9

  async function sesi(username: string, peran: KodePeran): Promise<PenggunaSesi> {
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", username).executeTakeFirstOrThrow();
    const baris = await d
      .selectFrom("peran_pengguna as pp")
      .leftJoin("opd as o", "o.id", "pp.opd_id")
      .select(["pp.peran", "pp.opd_id", "o.nama as opd_nama", "pp.dimensi_no"])
      .where("pp.pengguna_id", "=", p.id)
      .execute();
    const semuaPeran: CakupanPeran[] = baris.map((b) => ({ peran: b.peran, opdId: b.opd_id, opdNama: b.opd_nama, dimensiNo: b.dimensi_no }));
    return { sesiId: "00000000-0000-0000-0000-000000000000", ...p, wajibGantiSandi: false, peranAktif: peran, semuaPeran };
  }
  const kunci = (langkahId: string, opdId = dkp) => ({ opdId, langkahId, kejadian: 1 });
  const isi = (langkahId: string, tgl: string | null, ajukan: boolean, opdId = dkp) => ({ ...kunci(langkahId, opdId), tglRealisasi: tgl, tautan: null, keterangan: null, ajukan });
  const kemarin = () => { const t = new Date(`${hariIniWita()}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-berkas-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    sekretariat = await sesi("sekretariat", "sekretariat");
    operatorDkp = await sesi("operator.dkp", "operator");
    dkp = operatorDkp.semuaPeran[0]!.opdId!;
    bappeda = (await d.selectFrom("opd").select("id").where("kode", "=", "bappeda").executeTakeFirstOrThrow()).id;

    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("realisasi") }, klien);
    assert.ok(v.ok);
    await tetapkanKatalog(sekretariat, v.versiId, klien);
    const tahun = Number(hariIniWita().slice(0, 4)) + 1;
    await buatPeriode(sekretariat, tahun, klien);
    assert.ok((await mulaiPeriode(sekretariat, tahun, klien)).ok);
    const l = await d.selectFrom("katalog_langkah").select(["id", "no_asli", "dimensi_no"]).where("versi_id", "=", v.versiId).orderBy("dimensi_no").orderBy("urutan").execute();
    [renja25, renja26, lkpd8] = [l[0]!.id, l[1]!.id, l[2]!.id];
    // 25: semua OPD; 26: hanya Bappeda; 8 (D9): kabupaten.
    await aturPelaksana(sekretariat, { versiId: v.versiId, dimensiNo: 1, baris: [{ id: renja25, pelaksana: "semua_opd", opd: [] }, { id: renja26, pelaksana: "opd_tertentu", opd: [bappeda] }] }, klien);
    await aturPelaksana(sekretariat, { versiId: v.versiId, dimensiNo: 9, baris: [{ id: lkpd8, pelaksana: "kabupaten", opd: [] }] }, klien);
  });
  after(async () => {
    await d?.destroy();
    rmSync(folder, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await d.deleteFrom("realisasi_bukti").execute();
    // riwayat hanya-tambah: kosongkan lewat TRUNCATE (tidak memicu trigger baris).
    await sql`TRUNCATE riwayat_realisasi, realisasi CASCADE`.execute(d);
  });

  test("simpan draf membuat isian berstatus draf dan mencatat riwayat", async () => {
    const r = await simpanIsian(operatorDkp, { ...isi(renja25, kemarin(), false), keterangan: "SK sedang diparaf" }, klien);
    assert.deepEqual(r, { ok: true, pesan: "Draf tersimpan." });
    const row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "draf");
    assert.equal(row.tgl_realisasi, kemarin());
    assert.equal(row.keterangan, "SK sedang diparaf");
    const h = await d.selectFrom("riwayat_realisasi").select("aksi").execute();
    assert.deepEqual(h.map((x) => x.aksi), ["simpan-draf"]);
  });

  test("ajukan butuh tanggal dan minimal satu bukti; tanggal masa depan ditolak", async () => {
    assert.match((await simpanIsian(operatorDkp, isi(renja25, null, true), klien) as { pesan: string }).pesan, /tanggal realisasi/i);
    assert.match((await simpanIsian(operatorDkp, isi(renja25, kemarin(), true), klien) as { pesan: string }).pesan, /minimal satu berkas/i);
    const besok = new Date(`${hariIniWita()}T00:00:00Z`); besok.setUTCDate(besok.getUTCDate() + 1);
    const r = await simpanIsian(operatorDkp, isi(renja25, besok.toISOString().slice(0, 10), false), klien);
    assert.match((r as { pesan: string }).pesan, /melewati hari ini/);
    assert.equal(tanggalTerlalu("2020-01-01", 2027, "2026-12-18"), "Tanggal realisasi terlalu lama (sebelum 1 Januari 2026).");
  });

  test("unggah bukti: PDF disimpan di disk, jenis dari isi diperiksa, butir di luar daftar ditolak", async () => {
    const ok = await unggahBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, { nama: "..\\SK Tim Renja.pdf", isi: PDF }, klien);
    assert.deepEqual(ok, { ok: true, pesan: "Berkas terunggah." });
    const b = await d.selectFrom("berkas").selectAll().orderBy("dibuat_pada", "desc").executeTakeFirstOrThrow();
    assert.equal(b.nama_asli, "SK Tim Renja.pdf");
    assert.equal(b.tipe, "application/pdf");
    assert.match(b.lokasi, /^berkas\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.pdf$/);
    assert.ok(existsSync(join(folder, b.lokasi)));

    const exe = await unggahBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, { nama: "sk.pdf", isi: EXE }, klien);
    assert.match((exe as { pesan: string }).pesan, /tidak diizinkan/);
    const luar = await unggahBukti(operatorDkp, { ...kunci(renja25), slot: 2 }, { nama: "x.pdf", isi: PDF }, klien);
    assert.match((luar as { pesan: string }).pesan, /Butir bukti tidak dikenal/);
  });

  test("ajukan mengunci isian; tarik kembali membuka lagi; lepas bukti", async () => {
    await unggahBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, { nama: "sk.pdf", isi: PDF }, klien);
    const r = await simpanIsian(operatorDkp, isi(renja25, kemarin(), true), klien);
    assert.deepEqual(r, { ok: true, pesan: "Diajukan ke Sekretariat untuk diperiksa." });
    const row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "diajukan");
    assert.equal(row.diajukan_oleh, operatorDkp.id);
    assert.ok(row.diajukan_pada);
    const audit = await d.selectFrom("log_audit").select("aksi").where("entitas_id", "=", row.id).where("aksi", "=", "penilaian.ajukan").execute();
    assert.equal(audit.length, 1);

    assert.match((await simpanIsian(operatorDkp, isi(renja25, kemarin(), false), klien) as { pesan: string }).pesan, /tidak bisa diubah/);
    assert.match((await unggahBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, { nama: "b.pdf", isi: PDF }, klien) as { pesan: string }).pesan, /tidak bisa diubah/);
    assert.equal((await hapusBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, klien)).ok, false);

    assert.ok((await tarikPengajuan(operatorDkp, kunci(renja25), klien)).ok);
    const ditarik = await d.selectFrom("realisasi").select(["status", "diajukan_oleh"]).executeTakeFirstOrThrow();
    assert.deepEqual(ditarik, { status: "draf", diajukan_oleh: null });
    assert.equal((await tarikPengajuan(operatorDkp, kunci(renja25), klien)).ok, false);
    assert.ok((await hapusBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, klien)).ok);
    assert.equal((await d.selectFrom("realisasi_bukti").selectAll().execute()).length, 0);
  });

  test("hanya langkah yang wajib bagi OPD; OPD lain dan peran non-OPD ditolak", async () => {
    assert.match((await simpanIsian(operatorDkp, isi(renja26, kemarin(), false), klien) as { pesan: string }).pesan, /bukan kewajiban/);
    assert.match((await simpanIsian(operatorDkp, isi(lkpd8, kemarin(), false), klien) as { pesan: string }).pesan, /bukan kewajiban/);
    await assert.rejects(simpanIsian(operatorDkp, isi(renja25, kemarin(), false, bappeda), klien), AksesDitolak);
    await assert.rejects(simpanIsian(sekretariat, isi(renja25, kemarin(), false), klien), AksesDitolak);
    const kepalaBappeda = await sesi("kepala.bappeda", "kepala_opd");
    assert.ok((await simpanIsian(kepalaBappeda, isi(renja26, kemarin(), false, bappeda), klien)).ok);
  });

  test("hak unduh berkas: OPD pemilik, Sekretariat, koordinator dimensinya; OPD lain tidak", async () => {
    await unggahBukti(operatorDkp, { ...kunci(renja25), slot: 1 }, { nama: "sk.pdf", isi: PDF }, klien);
    const b = await d.selectFrom("berkas").select("id").orderBy("dibuat_pada", "desc").executeTakeFirstOrThrow();
    assert.ok(await berkasUntukDiunduh(await sesi("kepala.dkp", "kepala_opd"), b.id));
    assert.ok(await berkasUntukDiunduh(sekretariat, b.id));
    assert.ok(await berkasUntukDiunduh(await sesi("kepala.bappeda", "koordinator"), b.id)); // koordinator D1 & D9
    assert.equal(await berkasUntukDiunduh(await sesi("koordinator.pbj", "koordinator"), b.id), null); // D3
    assert.equal(await berkasUntukDiunduh(await sesi("kepala.bappeda", "kepala_opd"), b.id), null); // OPD lain
  });

  test("database menolak status diajukan tanpa tanggal dan pengaju", async () => {
    await simpanIsian(operatorDkp, isi(renja25, null, false), klien);
    await assert.rejects(d.updateTable("realisasi").set({ status: "diajukan" }).execute());
  });
});

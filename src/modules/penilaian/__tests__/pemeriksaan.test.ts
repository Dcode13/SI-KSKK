// Tes pemeriksaan berkas oleh Sekretariat (ST-05, ST-06, ST-10) terhadap PostgreSQL sungguhan.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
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
import { dataAntrean, dataPeriksa, periksaIsian } from "../pemeriksaan";
import { dataRealisasiOpd } from "../queries";
import { cekOtomatis } from "../rumus";
import { skemaPeriksa } from "../schema";
import { simpanIsian, tarikPengajuan, unggahBukti } from "../service";

const klien = { ip: "10.0.0.4", userAgent: "tes" };
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46]);

describe("cekOtomatis (murni)", () => {
  const dasar = { tglRealisasi: "2027-02-10", batas: "2027-02-15", butir: 2, terunggah: 2, hariIni: "2027-03-01" };
  test("isian wajar tanpa peringatan", () => assert.deepEqual(cekOtomatis(dasar), []));
  test("KD-02 bukti belum lengkap", () => assert.match(cekOtomatis({ ...dasar, terunggah: 1 })[0]!, /1 dari 2 butir/));
  test("KD-04 lebih dari 90 hari sebelum batas", () => {
    assert.equal(cekOtomatis({ ...dasar, tglRealisasi: "2026-11-17" }).length, 0); // tepat 90 hari
    assert.match(cekOtomatis({ ...dasar, tglRealisasi: "2026-11-16" })[0]!, /lebih dari 90 hari/);
  });
  test("batas belum bisa dihitung", () => assert.match(cekOtomatis({ ...dasar, batas: null })[0]!, /kecepatan belum ada/));
});

describe("skemaPeriksa", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  test("kembalikan wajib catatan minimal 10 karakter", () => {
    assert.equal(skemaPeriksa.safeParse({ keputusan: "kembalikan", realisasiId: id, catatan: " kurang " }).success, false);
    assert.equal(skemaPeriksa.safeParse({ keputusan: "kembalikan", realisasiId: id, catatan: "Jadwal belum ada" }).success, true);
  });
  test("teruskan hanya menerima 0, 50, 100", () => {
    assert.equal(skemaPeriksa.safeParse({ keputusan: "teruskan", realisasiId: id, ketepatan: "75", catatan: "" }).success, false);
    const v = skemaPeriksa.parse({ keputusan: "teruskan", realisasiId: id, ketepatan: "50", catatan: "  " });
    assert.deepEqual(v, { keputusan: "teruskan", realisasiId: id, ketepatan: 50, catatan: null });
  });
});

describe("pemeriksaan berkas oleh Sekretariat (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
  let sekretariat: PenggunaSesi;
  let operatorDkp: PenggunaSesi;
  let dkp: string;
  let renja25: string;
  const hariIni = hariIniWita();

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
  const kunci = () => ({ opdId: dkp, langkahId: renja25, kejadian: 1 });
  const kemarin = () => { const t = new Date(`${hariIni}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };

  /** OPD mengunggah satu bukti dan mengajukan; mengembalikan id isian. */
  async function ajukan(): Promise<string> {
    await unggahBukti(operatorDkp, { ...kunci(), slot: 1 }, { nama: "sk.pdf", isi: PDF }, klien);
    const r = await simpanIsian(operatorDkp, { ...kunci(), tglRealisasi: kemarin(), tautan: null, keterangan: null, ajukan: true }, klien);
    assert.ok(r.ok, JSON.stringify(r));
    return (await d.selectFrom("realisasi").select("id").executeTakeFirstOrThrow()).id;
  }
  const teruskan = (realisasiId: string, ketepatan: 0 | 50 | 100, catatan: string | null = null) =>
    periksaIsian(sekretariat, { keputusan: "teruskan", realisasiId, ketepatan, catatan }, klien);
  const kembalikan = (realisasiId: string, catatan: string) => periksaIsian(sekretariat, { keputusan: "kembalikan", realisasiId, catatan }, klien);

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-periksa-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    sekretariat = await sesi("sekretariat", "sekretariat");
    operatorDkp = await sesi("operator.dkp", "operator");
    dkp = operatorDkp.semuaPeran[0]!.opdId!;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("periksa") }, klien);
    assert.ok(v.ok);
    await tetapkanKatalog(sekretariat, v.versiId, klien);
    const tahun = Number(hariIni.slice(0, 4)) + 1;
    await buatPeriode(sekretariat, tahun, klien);
    assert.ok((await mulaiPeriode(sekretariat, tahun, klien)).ok);
    const l = await d.selectFrom("katalog_langkah").select("id").where("versi_id", "=", v.versiId).orderBy("dimensi_no").orderBy("urutan").execute();
    renja25 = l[0]!.id;
    await aturPelaksana(sekretariat, { versiId: v.versiId, dimensiNo: 1, baris: [{ id: renja25, pelaksana: "semua_opd", opd: [] }] }, klien);
  });
  after(async () => {
    await d?.destroy();
    rmSync(folder, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await d.deleteFrom("realisasi_bukti").execute();
    await sql`TRUNCATE riwayat_realisasi, realisasi CASCADE`.execute(d);
  });

  test("ST-06 teruskan: status diperiksa, usulan tersimpan, OPD tidak bisa menarik, catatan tidak terlihat OPD", async () => {
    const id = await ajukan();
    const r = await teruskan(id, 50, "Jadwal penyusunan belum dilampirkan.");
    assert.deepEqual(r, { ok: true, pesan: "Diteruskan ke Sekretaris Tim dengan usulan ketepatan 50." });
    const row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "diperiksa");
    assert.equal(row.usulan_ketepatan, 50);
    assert.equal(row.catatan_periksa, "Jadwal penyusunan belum dilampirkan.");
    assert.equal(row.diperiksa_oleh, sekretariat.id);
    assert.ok(row.diperiksa_pada);
    const audit = await d.selectFrom("log_audit").select("aksi").where("entitas_id", "=", id).where("aksi", "=", "penilaian.teruskan").execute();
    assert.equal(audit.length, 1);

    assert.equal((await tarikPengajuan(operatorDkp, kunci(), klien)).ok, false);
    assert.match((await teruskan(id, 100) as { pesan: string }).pesan, /tidak lagi menunggu pemeriksaan/);

    const opd = (await dataRealisasiOpd(row.periode_tahun, [dkp])).get(`${dkp}:${renja25}:1`)!;
    const h = opd.riwayat.find((x) => x.aksi === "teruskan")!;
    assert.equal(h.catatan, null);
  });

  test("usulan di bawah 100 wajib catatan", async () => {
    const id = await ajukan();
    assert.match((await teruskan(id, 0) as { pesan: string }).pesan, /tulis catatan/);
    assert.ok((await teruskan(id, 100)).ok);
  });

  test("ST-05 kembalikan: OPD melihat catatan, bisa memperbaiki dan mengajukan ulang (ST-10)", async () => {
    const id = await ajukan();
    assert.deepEqual(await kembalikan(id, "SK tim belum ditandatangani Kepala OPD."), { ok: true, pesan: "Dikembalikan ke perangkat daerah untuk diperbaiki." });
    const row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "dikembalikan");
    assert.equal(row.catatan_kembali, "SK tim belum ditandatangani Kepala OPD.");
    assert.equal(row.usulan_ketepatan, null);

    const opd = (await dataRealisasiOpd(row.periode_tahun, [dkp])).get(`${dkp}:${renja25}:1`)!;
    assert.equal(opd.catatanKembali, "SK tim belum ditandatangani Kepala OPD.");

    // OPD mengganti bukti dan mengajukan ulang.
    assert.ok((await unggahBukti(operatorDkp, { ...kunci(), slot: 1 }, { nama: "sk-ttd.pdf", isi: PDF }, klien)).ok);
    assert.ok((await simpanIsian(operatorDkp, { ...kunci(), tglRealisasi: kemarin(), tautan: null, keterangan: "Sudah ditandatangani", ajukan: true }, klien)).ok);
    const antrean = await dataAntrean(sekretariat, hariIni);
    assert.ok(antrean.periode);
    assert.equal(antrean.isian.length, 1);
    assert.equal(antrean.isian[0]!.ulang, true);
    assert.equal(antrean.jumlah.diajukan, 1);
  });

  test("antrean dan halaman periksa: draf tidak tampil, kecepatan dan usulan sistem dihitung", async () => {
    await simpanIsian(operatorDkp, { ...kunci(), tglRealisasi: kemarin(), tautan: null, keterangan: null, ajukan: false }, klien);
    const draf = (await d.selectFrom("realisasi").select("id").executeTakeFirstOrThrow()).id;
    const a0 = await dataAntrean(sekretariat, hariIni);
    assert.ok(a0.periode);
    assert.equal(a0.isian.length, 0);
    assert.equal(await dataPeriksa(sekretariat, draf, hariIni), null);

    const id = await ajukan();
    const x = (await dataPeriksa(sekretariat, id, hariIni))!;
    assert.equal(x.status, "diajukan");
    assert.equal(x.batas, `${Number(hariIni.slice(0, 4)) + 1}-02-15`); // "15 Februari N-1" untuk tahun kerja berikutnya
    assert.equal(x.kecepatan?.skor, 100);
    assert.equal(x.usulanSistem, 100); // 1 dari 1 butir
    assert.equal(x.butir.length, 1);
    assert.ok(x.butir[0]!.berkas);
    assert.deepEqual(x.riwayat.map((h) => h.aksi).slice(0, 1), ["ajukan"]);
  });

  test("hanya Sekretariat yang boleh memeriksa", async () => {
    const id = await ajukan();
    await assert.rejects(periksaIsian(operatorDkp, { keputusan: "teruskan", realisasiId: id, ketepatan: 100, catatan: null }, klien), AksesDitolak);
    await assert.rejects(periksaIsian(await sesi("sekretaris", "sekretaris"), { keputusan: "teruskan", realisasiId: id, ketepatan: 100, catatan: null }, klien), AksesDitolak);
    await assert.rejects(dataAntrean(operatorDkp, hariIni), AksesDitolak);
  });

  test("database menolak dikembalikan tanpa catatan dan diperiksa tanpa usulan", async () => {
    const id = await ajukan();
    await assert.rejects(d.updateTable("realisasi").set({ status: "dikembalikan" }).where("id", "=", id).execute());
    await assert.rejects(d.updateTable("realisasi").set({ status: "diperiksa" }).where("id", "=", id).execute());
    await assert.rejects(d.updateTable("realisasi").set({ usulan_ketepatan: 75 }).where("id", "=", id).execute());
  });
});

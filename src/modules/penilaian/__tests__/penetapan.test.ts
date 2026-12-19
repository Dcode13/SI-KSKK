// Tes penetapan nilai oleh Sekretaris (ST-07, ST-08, PN-03, PN-04) terhadap PostgreSQL sungguhan.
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
import { dataAntrean, dataPeriksa, periksaIsian, tetapkanIsian } from "../pemeriksaan";
import { dataRealisasiOpd } from "../queries";
import { dataPeringkatSendiri, dataRekapNilai } from "../rekap";
import { nilaiLangkah } from "../rumus";
import { simpanIsian, tarikPengajuan, unggahBukti } from "../service";

const klien = { ip: "10.0.0.8", userAgent: "tes" };
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46]);

describe("nilaiLangkah (PN-04)", () => {
  test("rata-rata kecepatan dan ketepatan; tanpa kecepatan = ketepatan", () => {
    assert.equal(nilaiLangkah(100, 50), 75);
    assert.equal(nilaiLangkah(0, 0), 0);
    assert.equal(nilaiLangkah(null, 50), 50);
  });
});

describe("penetapan nilai oleh Sekretaris (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
  let sekretariat: PenggunaSesi;
  let sekretaris: PenggunaSesi;
  let operatorDkp: PenggunaSesi;
  let dkp: string;
  let k25: string;
  const hariIni = hariIniWita();
  const tahun = Number(hariIni.slice(0, 4)) + 1;

  async function sesi(username: string, peran: KodePeran): Promise<PenggunaSesi> {
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", username).executeTakeFirstOrThrow();
    const baris = await d.selectFrom("peran_pengguna as pp").leftJoin("opd as o", "o.id", "pp.opd_id").select(["pp.peran", "pp.opd_id", "o.nama as opd_nama", "pp.dimensi_no"]).where("pp.pengguna_id", "=", p.id).execute();
    const semuaPeran: CakupanPeran[] = baris.map((b) => ({ peran: b.peran, opdId: b.opd_id, opdNama: b.opd_nama, dimensiNo: b.dimensi_no }));
    return { sesiId: "00000000-0000-0000-0000-000000000000", ...p, wajibGantiSandi: false, peranAktif: peran, semuaPeran };
  }
  const kunci = () => ({ opdId: dkp, langkahId: k25, kejadian: 1 });

  /** OPD mengajukan, Sekretariat meneruskan dengan usulan 50; mengembalikan id isian. */
  async function siapDitetapkan(): Promise<string> {
    await unggahBukti(operatorDkp, { ...kunci(), slot: 1 }, { nama: "sk.pdf", isi: PDF }, klien);
    const kemarin = new Date(`${hariIni}T00:00:00Z`); kemarin.setUTCDate(kemarin.getUTCDate() - 1);
    assert.ok((await simpanIsian(operatorDkp, { ...kunci(), tglRealisasi: kemarin.toISOString().slice(0, 10), tautan: null, keterangan: null, ajukan: true }, klien)).ok);
    const id = (await d.selectFrom("realisasi").select("id").executeTakeFirstOrThrow()).id;
    assert.ok((await periksaIsian(sekretariat, { keputusan: "teruskan", realisasiId: id, ketepatan: 50, catatan: "Jadwal belum dilampirkan." }, klien)).ok);
    return id;
  }

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-penetapan-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    sekretariat = await sesi("sekretariat", "sekretariat");
    sekretaris = await sesi("sekretaris", "sekretaris");
    operatorDkp = await sesi("operator.dkp", "operator");
    dkp = operatorDkp.semuaPeran[0]!.opdId!;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("penetapan") }, klien);
    assert.ok(v.ok);
    await tetapkanKatalog(sekretariat, v.versiId, klien);
    await buatPeriode(sekretariat, tahun, klien);
    assert.ok((await mulaiPeriode(sekretariat, tahun, klien)).ok);
    k25 = (await d.selectFrom("katalog_langkah").select("id").where("versi_id", "=", v.versiId).orderBy("dimensi_no").orderBy("urutan").executeTakeFirstOrThrow()).id;
    await aturPelaksana(sekretariat, { versiId: v.versiId, dimensiNo: 1, baris: [{ id: k25, pelaksana: "semua_opd", opd: [] }] }, klien);
  });
  after(async () => {
    await d?.destroy();
    rmSync(folder, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await sql`TRUNCATE realisasi_bukti, riwayat_realisasi, realisasi CASCADE`.execute(d);
  });

  test("ST-08: tetapkan menyimpan kecepatan, ketepatan, nilai; status final dan terkunci", async () => {
    const id = await siapDitetapkan();
    // Berbeda dari usulan tanpa alasan ditolak.
    assert.match((await tetapkanIsian(sekretaris, { keputusan: "tetapkan", realisasiId: id, ketepatan: 100, catatan: null }, klien) as { pesan: string }).pesan, /berbeda dari usulan/);
    const r = await tetapkanIsian(sekretaris, { keputusan: "tetapkan", realisasiId: id, ketepatan: 50, catatan: null }, klien);
    assert.deepEqual(r, { ok: true, pesan: "Nilai ditetapkan: 75." });
    const row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "terverifikasi");
    assert.equal(row.skor_kecepatan, 100);
    assert.equal(row.ketepatan_akhir, 50);
    assert.equal(Number(row.nilai_langkah), 75);
    assert.equal(row.dinilai, true);
    assert.equal(row.ditetapkan_oleh, sekretaris.id);

    // Final: tidak bisa ditetapkan ulang, ditarik, diubah lewat database, atau buktinya diganti.
    assert.match((await tetapkanIsian(sekretaris, { keputusan: "tetapkan", realisasiId: id, ketepatan: 0, catatan: "x" }, klien) as { pesan: string }).pesan, /tidak sedang menunggu penetapan/);
    assert.equal((await tarikPengajuan(operatorDkp, kunci(), klien)).ok, false);
    await assert.rejects(d.updateTable("realisasi").set({ ketepatan_akhir: 100 }).where("id", "=", id).execute(), /final/);
    await assert.rejects(d.deleteFrom("realisasi_bukti").where("realisasi_id", "=", id).execute(), /terverifikasi/);

    // OPD melihat hasilnya.
    const opd = (await dataRealisasiOpd(tahun, [dkp])).get(`${dkp}:${k25}:1`)!;
    assert.deepEqual(opd.hasil, { kecepatan: 100, ketepatan: 50, nilai: 75, dinilai: true });
    const x = (await dataPeriksa(sekretaris, id, hariIni))!;
    assert.equal(x.penetapan?.nilai, 75);
  });

  test("ST-07: kembalikan ke Sekretariat dengan catatan; Sekretariat meneruskan lagi dan catatannya hilang", async () => {
    const id = await siapDitetapkan();
    assert.match((await tetapkanIsian(sekretaris, { keputusan: "kembalikan", realisasiId: id, catatan: "pendek" }, klien) as { pesan: string }).pesan, /minimal/);
    assert.ok((await tetapkanIsian(sekretaris, { keputusan: "kembalikan", realisasiId: id, catatan: "Periksa ulang tanggal SK pada bukti." }, klien)).ok);
    let row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "diajukan");
    assert.equal(row.catatan_sekretaris, "Periksa ulang tanggal SK pada bukti.");
    const a = await dataAntrean(sekretariat, hariIni);
    assert.ok(a.periode);
    assert.equal(a.isian[0]!.dikembalikanSekretaris, true);
    // Catatan internal Tim tidak tampil ke OPD.
    const opd = (await dataRealisasiOpd(tahun, [dkp])).get(`${dkp}:${k25}:1`)!;
    assert.equal(opd.riwayat.find((h) => h.aksi === "kembalikan-sekretariat")!.catatan, null);

    assert.ok((await periksaIsian(sekretariat, { keputusan: "teruskan", realisasiId: id, ketepatan: 100, catatan: null }, klien)).ok);
    row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.status, "diperiksa");
    assert.equal(row.catatan_sekretaris, null);
  });

  test("hanya Sekretaris yang menetapkan; Sekretaris boleh melihat antrean", async () => {
    const id = await siapDitetapkan();
    await assert.rejects(tetapkanIsian(sekretariat, { keputusan: "tetapkan", realisasiId: id, ketepatan: 50, catatan: null }, klien), AksesDitolak);
    await assert.rejects(tetapkanIsian(operatorDkp, { keputusan: "tetapkan", realisasiId: id, ketepatan: 50, catatan: null }, klien), AksesDitolak);
    await assert.rejects(periksaIsian(sekretaris, { keputusan: "teruskan", realisasiId: id, ketepatan: 50, catatan: "x" }, klien), AksesDitolak);
    const a = await dataAntrean(sekretaris, hariIni);
    assert.ok(a.periode);
    assert.equal(a.jumlah.diperiksa, 1);
  });
  test("PN-09: rekap nilai semua OPD untuk Tim; OPD tidak boleh membuka", async () => {
    const id = await siapDitetapkan();
    assert.ok((await tetapkanIsian(sekretaris, { keputusan: "tetapkan", realisasiId: id, ketepatan: 50, catatan: null }, klien)).ok);
    const r = await dataRekapNilai(sekretaris, hariIni, dkp);
    assert.ok(r.periode);
    const b = r.baris.find((x) => x.opdId === dkp)!;
    assert.equal(b.hasil.rata, 75);
    assert.ok(b.hasil.capaian > 0 && b.hasil.capaian < 75, "langkah lain belum dinilai");
    assert.equal(b.hasil.kategori, null);
    assert.equal(b.peringkat, 1);
    assert.equal(r.baris[0]!.opdId, dkp);
    assert.equal(r.opdBernilai, 1);
    assert.equal(r.rataKabupaten, 75);
    assert.equal(r.kemajuan.terverifikasi, 1);
    assert.equal(Object.values(r.kemajuan).reduce((x, y) => x + y, 0), r.baris.reduce((n, y) => n + Object.values(y.kemajuan).reduce((p, q) => p + q, 0), 0));
    assert.equal(r.capaianKabupaten, Math.round((b.hasil.capaian / r.baris.length) * 100) / 100);
    assert.equal(r.kategoriKabupaten, null);
    assert.equal(r.dimensi.find((x) => x.no === 1)!.rata, 75);
    assert.equal(r.pilih?.opdId, dkp);
    assert.ok(r.langkahPilih && Object.keys(r.langkahPilih).length > 0);
    // OPD lain belum punya nilai: tanpa peringkat.
    assert.ok(r.baris.filter((x) => x.opdId !== dkp).every((x) => x.peringkat === null));
    for (const p of ["sekretariat", "ketua", "pengarah"] as const) assert.ok((await dataRekapNilai({ ...sekretaris, peranAktif: p }, hariIni)).periode);
    await assert.rejects(dataRekapNilai(operatorDkp, hariIni), AksesDitolak);
    // OPD hanya menerima peringkatnya sendiri, tanpa nama atau nilai OPD lain (keputusan 0007).
    assert.deepEqual(await dataPeringkatSendiri(operatorDkp, hariIni), { peringkat: 1, dari: r.baris.length });
    await assert.rejects(dataPeringkatSendiri(sekretaris, hariIni), AksesDitolak);
  });
});

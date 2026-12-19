// Tes rencana aksi OPD berkerangka Instrumen (keputusan 0003).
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
import { uraiBatas } from "@/modules/master/aturan-batas";
import { aturPelaksana, buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog } from "@/modules/master/service";
import { dataAntrean, dataPeriksa } from "@/modules/penilaian/pemeriksaan";
import { simpanIsian, unggahBukti } from "@/modules/penilaian/service";
import { dataLangkahOpd, dataRencanaKerja } from "../data";
import { dataKegiatanSekretariat } from "../sekretariat";
import { ajukanKegiatan, hapusKegiatan, hapusRincian, putuskanKegiatan, simpanKegiatan, tambahRincian } from "../service";
import { susunLangkahOpd, type KatalogSusun } from "../susun";

const klien = { ip: "10.0.0.6", userAgent: "tes" };
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46]);

describe("susunLangkahOpd (murni)", () => {
  const katalog: KatalogSusun = {
    subbab: [{ id: "sD", dimensi_no: 1, kode: "D", judul: "Renja PD & Perubahan", urutan: 1 }],
    langkah: [
      { id: "k25", subbab_id: "sD", dimensi_no: 1, urutan: 1, no_asli: "25", langkah: "Pembentukan Tim Penyusun Renja PD", variabel: null, sumber_bukti: "SK Tim", batas_teks: null, target_ketepatan: "SK diterbitkan", jenis_batas: "tanggal_ta", aturan_batas: uraiBatas("Paling lambat 15 Februari N-1"), pelaksana: "semua_opd", opd: [] },
      { id: "k26", subbab_id: "sD", dimensi_no: 1, urutan: 2, no_asli: "26", langkah: "Rancangan Renja", variabel: null, sumber_bukti: null, batas_teks: null, target_ketepatan: null, jenis_batas: "tanggal_ta", aturan_batas: uraiBatas("Paling lambat 1 Maret N-1"), pelaksana: "opd_tertentu", opd: ["bappeda"] },
    ],
  };
  test("kerangka Instrumen yang berlaku ditambah kegiatan khusus yang disahkan, dikelompokkan per dimensi", () => {
    const h = susunLangkahOpd({
      katalog, opdId: "dkp", tahun: 2027, hariIni: "2026-12-18",
      kegiatan: [{ id: "g1", dimensi_no: 1, kode: "1.2.3", langkah: "Validasi data NBM", variabel: null, sumber_bukti: "BA validasi; kertas kerja", batas: "2027-03-15", target_ketepatan: "Data terverifikasi" }],
    });
    assert.deepEqual(h.langkah.map((l) => [l.kunci, l.sumber, l.dinilai]), [["k25", "instrumen", true], ["g1", "khusus", false]]); // keputusan 0004
    assert.equal(h.langkah[0]!.kejadian[0]!.batas, "2027-02-15");
    const g = h.langkah[1]!;
    assert.equal(g.grup.kunci, "khusus:1");
    assert.deepEqual(g.bukti, ["BA validasi", "kertas kerja"]);
    assert.equal(g.kejadian[0]!.batas, "2027-03-15");
  });
});

describe("rencana aksi OPD (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
  let sekretariat: PenggunaSesi;
  let operatorDkp: PenggunaSesi;
  let dkp: string;
  let k25: string;
  const hariIni = hariIniWita();
  const tahun = Number(hariIni.slice(0, 4)) + 1;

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
  const kegiatanBaru = (x: Partial<Parameters<typeof simpanKegiatan>[1]> = {}) => ({
    id: null, opdId: dkp, dimensiNo: 1, kode: "1.2.3", langkah: "Memvalidasi dan menganalisis data NBM, PPH, FSVA", variabel: "Keakuratan data",
    sumberBukti: "Berita acara validasi; kertas kerja", batas: `${tahun}-03-15`, targetKetepatan: "Tidak ada data belum terverifikasi", ...x,
  });
  const rin = (uraian: string, tanggal: string | null, x: { kode?: string; sumberBukti?: string } = {}) => ({
    opdId: dkp, langkahId: k25, kode: x.kode ?? null, uraian, variabel: null, sumberBukti: x.sumberBukti ?? null, target: null, tanggal,
  });
  const satuKegiatan = async () => (await d.selectFrom("kegiatan_khusus").selectAll().orderBy("dibuat_pada", "desc").executeTakeFirstOrThrow());

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-rencana-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    sekretariat = await sesi("sekretariat", "sekretariat");
    operatorDkp = await sesi("operator.dkp", "operator");
    dkp = operatorDkp.semuaPeran[0]!.opdId!;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("rencana") }, klien);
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
    await d.deleteFrom("realisasi_bukti").execute();
    await sql`TRUNCATE riwayat_realisasi, realisasi, rincian_tahapan, kegiatan_khusus CASCADE`.execute(d);
  });

  test("kegiatan khusus: draf → diajukan → dikembalikan → diperbaiki → disahkan, lalu terkunci", async () => {
    assert.ok((await simpanKegiatan(operatorDkp, kegiatanBaru(), klien)).ok);
    const k = await satuKegiatan();
    assert.equal(k.status, "draf");
    // Draf belum masuk daftar langkah yang dinilai.
    assert.ok(!(await dataLangkahOpd([dkp], hariIni))!.perOpd.get(dkp)!.langkah.some((l) => l.kunci === k.id));

    assert.ok((await ajukanKegiatan(operatorDkp, dkp, k.id, klien)).ok);
    assert.equal((await simpanKegiatan(operatorDkp, kegiatanBaru({ id: k.id, langkah: "Ubah saat diajukan" }), klien)).ok, false);
    assert.match((await putuskanKegiatan(sekretariat, { id: k.id, keputusan: "kembalikan", catatan: "pendek" }, klien) as { pesan: string }).pesan, /minimal/);
    assert.ok((await putuskanKegiatan(sekretariat, { id: k.id, keputusan: "kembalikan", catatan: "Batas terlalu longgar, majukan ke akhir Februari." }, klien)).ok);

    assert.ok((await simpanKegiatan(operatorDkp, kegiatanBaru({ id: k.id, batas: `${tahun}-02-28` }), klien)).ok);
    assert.ok((await ajukanKegiatan(operatorDkp, dkp, k.id, klien)).ok);
    const s = await dataKegiatanSekretariat(sekretariat);
    assert.ok(s.periode);
    assert.equal(s.jumlah.diajukan, 1);
    assert.ok((await putuskanKegiatan(sekretariat, { id: k.id, keputusan: "sahkan", catatan: null }, klien)).ok);

    const l = (await dataLangkahOpd([dkp], hariIni))!.perOpd.get(dkp)!.langkah.find((x) => x.kunci === k.id)!;
    assert.equal(l.sumber, "khusus");
    assert.equal(l.kejadian[0]!.batas, `${tahun}-02-28`);
    assert.equal((await hapusKegiatan(operatorDkp, dkp, k.id, klien)).ok, false);
    await assert.rejects(d.updateTable("kegiatan_khusus").set({ batas: `${tahun}-12-31` }).where("id", "=", k.id).execute(), /terkunci/);
  });

  test("kegiatan khusus yang disahkan diisi OPD dan diperiksa Sekretariat seperti langkah Instrumen", async () => {
    await simpanKegiatan(operatorDkp, kegiatanBaru(), klien);
    const k = await satuKegiatan();
    await ajukanKegiatan(operatorDkp, dkp, k.id, klien);
    await putuskanKegiatan(sekretariat, { id: k.id, keputusan: "sahkan", catatan: null }, klien);

    const kunci = { opdId: dkp, langkahId: k.id, kejadian: 1 };
    assert.ok((await unggahBukti(operatorDkp, { ...kunci, slot: 2 }, { nama: "kertas.pdf", isi: PDF }, klien)).ok);
    const kemarin = new Date(`${hariIni}T00:00:00Z`); kemarin.setUTCDate(kemarin.getUTCDate() - 1);
    assert.ok((await simpanIsian(operatorDkp, { ...kunci, tglRealisasi: kemarin.toISOString().slice(0, 10), tautan: null, keterangan: null, ajukan: true }, klien)).ok);
    const row = await d.selectFrom("realisasi").selectAll().executeTakeFirstOrThrow();
    assert.equal(row.langkah_id, null);
    assert.equal(row.kegiatan_id, k.id);

    const a = await dataAntrean(sekretariat, hariIni);
    assert.ok(a.periode);
    assert.equal(a.isian[0]!.khususOpd, true);
    assert.equal(a.isian[0]!.butir, 2);
    const x = (await dataPeriksa(sekretariat, row.id, hariIni))!;
    assert.equal(x.batas, `${tahun}-03-15`);
    assert.equal(x.langkah.sumber, "khusus");
  });

  test("rincian tahapan: hanya di langkah Instrumen dan tidak boleh melewati batasnya", async () => {
    const r = await tambahRincian(operatorDkp, rin("Rapat penyusunan jadwal", `${tahun}-02-20`), klien);
    assert.match((r as { pesan: string }).pesan, /melewati batas Instrumen/);
    assert.ok((await tambahRincian(operatorDkp, rin("Rapat penyusunan jadwal", `${tahun}-01-20`), klien)).ok);
    assert.ok((await tambahRincian(operatorDkp, rin("Penerbitan SK tim", null), klien)).ok);
    const kerja = await dataRencanaKerja(tahun, dkp);
    assert.deepEqual(kerja.rincianPerLangkah.get(k25)!.map((x) => x.uraian), ["Rapat penyusunan jadwal", "Penerbitan SK tim"]);
    // Rincian tidak menambah langkah yang dinilai.
    const susun = (await dataLangkahOpd([dkp], hariIni))!.perOpd.get(dkp)!;
    assert.equal(susun.langkah.filter((l) => l.kunci === k25).length, 1);
  });

  test("pilihan B: sumber bukti rincian menjadi butir unggahan tambahan; rincian terkunci selama isian diproses Tim", async () => {
    assert.ok((await tambahRincian(operatorDkp, rin("Membentuk tim penyusun Renja", `${tahun}-02-05`, { kode: "1.1.1", sumberBukti: "SK tim; jadwal penyusunan; SK Tim Penyusun Renja" }), klien)).ok);
    const l = (await dataLangkahOpd([dkp], hariIni))!.perOpd.get(dkp)!.langkah.find((x) => x.kunci === k25)!;
    // Butir Instrumen dulu, lalu butir rincian; "SK tim" dan "SK Tim Penyusun Renja" dianggap dokumen yang sama.
    assert.deepEqual(l.bukti, ["SK Tim Penyusun Renja", "jadwal penyusunan (rincian 1.1.1)"]);

    const kunci = { opdId: dkp, langkahId: k25, kejadian: 1 };
    assert.ok((await unggahBukti(operatorDkp, { ...kunci, slot: 2 }, { nama: "jadwal.pdf", isi: PDF }, klien)).ok); // butir rincian
    const kemarin = new Date(`${hariIni}T00:00:00Z`); kemarin.setUTCDate(kemarin.getUTCDate() - 1);
    assert.ok((await simpanIsian(operatorDkp, { ...kunci, tglRealisasi: kemarin.toISOString().slice(0, 10), tautan: null, keterangan: null, ajukan: true }, klien)).ok);
    assert.match((await tambahRincian(operatorDkp, rin("Rincian baru", null), klien) as { pesan: string }).pesan, /sedang diproses Tim/);
    const r = (await dataRencanaKerja(tahun, dkp)).rincianPerLangkah.get(k25)![0]!;
    assert.equal(r.sumberBukti, "SK tim; jadwal penyusunan; SK Tim Penyusun Renja");
    assert.match((await hapusRincian(operatorDkp, dkp, r.id, klien) as { pesan: string }).pesan, /sedang diproses Tim/);
  });

  test("hak akses: OPD lain dan peran non-OPD ditolak; hanya Sekretariat yang mengesahkan", async () => {
    const bappeda = (await d.selectFrom("opd").select("id").where("kode", "=", "bappeda").executeTakeFirstOrThrow()).id;
    await assert.rejects(simpanKegiatan(operatorDkp, kegiatanBaru({ opdId: bappeda }), klien), AksesDitolak);
    await assert.rejects(simpanKegiatan(sekretariat, kegiatanBaru(), klien), AksesDitolak);
    await simpanKegiatan(operatorDkp, kegiatanBaru(), klien);
    const k = await satuKegiatan();
    await ajukanKegiatan(operatorDkp, dkp, k.id, klien);
    await assert.rejects(putuskanKegiatan(operatorDkp, { id: k.id, keputusan: "sahkan", catatan: null }, klien), AksesDitolak);
    assert.match((await simpanKegiatan(operatorDkp, kegiatanBaru({ batas: `${tahun + 3}-01-01` }), klien) as { pesan: string }).pesan, /Batas waktu harus antara/);
  });
});

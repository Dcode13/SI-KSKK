// Tes templat Excel rencana aksi OPD: unduh → isi → unggah kembali (keputusan 0003).
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import ExcelJS from "exceljs";
import { sql } from "kysely";
import { lewatiTanpaDb, siapkanDbUji } from "../../../../tests/helpers/db";
import { berkasInstrumenUji } from "../../../../tests/helpers/instrumen";
import type { CakupanPeran, KodePeran, PenggunaSesi } from "@/core/auth/peran";
import type { Db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { aturPelaksana, buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog } from "@/modules/master/service";
import { dataRencanaKerja, dataTemplat } from "../data";
import { ajukanKegiatan, imporTemplat } from "../service";
import { bacaTanggalSel, bacaTemplat, buatTemplat, namaBerkasTemplat, PENANDA_KHUSUS } from "../templat";

const klien = { ip: "10.0.0.7", userAgent: "tes" };

describe("bacaTanggalSel", () => {
  test("tanggal Excel, dd/mm/yyyy, kosong, dan tanggal mustahil", () => {
    assert.deepEqual(bacaTanggalSel(new Date("2027-03-15T00:00:00Z"), ""), { tanggal: "2027-03-15", galat: null });
    assert.deepEqual(bacaTanggalSel("15/3/2027", "15/3/2027"), { tanggal: "2027-03-15", galat: null });
    assert.deepEqual(bacaTanggalSel(null, ""), { tanggal: null, galat: null });
    assert.match(bacaTanggalSel("29/02/2027", "29/02/2027").galat!, /tidak ada di kalender/);
    assert.match(bacaTanggalSel("akhir Maret", "akhir Maret").galat!, /bukan tanggal/);
  });
});

describe("templat Excel rencana aksi OPD (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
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

  /** Unduh templat lalu ubah seperti yang dilakukan OPD di Excel. */
  async function isiTemplat(ubah: (ws: ExcelJS.Worksheet) => void): Promise<Uint8Array> {
    const isi = (await dataTemplat(dkp, "Dinas Ketahanan Pangan", hariIni))!;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await buatTemplat(isi)) as unknown as ExcelJS.Buffer);
    ubah(wb.worksheets.find((w) => w.name.startsWith("D1 "))!);
    return new Uint8Array(await wb.xlsx.writeBuffer());
  }
  const barisInstrumen = (ws: ExcelJS.Worksheet) => { let n = 0; ws.eachRow((r, i) => { if (!n && r.getCell(1).text === "INSTRUMEN") n = i; }); return n; };
  const barisPenanda = (ws: ExcelJS.Worksheet) => { let n = 0; ws.eachRow((r, i) => { if (r.getCell(1).text.startsWith(PENANDA_KHUSUS)) n = i; }); return n; };

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-templat-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    const sekretariat = await sesi("sekretariat", "sekretariat");
    operatorDkp = await sesi("operator.dkp", "operator");
    dkp = operatorDkp.semuaPeran[0]!.opdId!;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("templat") }, klien);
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
    await sql`TRUNCATE rincian_tahapan, kegiatan_khusus CASCADE`.execute(d);
  });

  test("templat memuat langkah Instrumen; rincian dan kegiatan khusus yang diisi tersimpan; unduhan berikutnya memuatnya", async () => {
    const berkas = await isiTemplat((ws) => {
      const n = barisInstrumen(ws);
      ws.spliceRows(n + 1, 0, ["", "1.1.1", "Rapat penyusunan jadwal", "Ketersediaan jadwal", "Jadwal penyusunan; notulen", new Date(`${tahun}-01-20T00:00:00Z`), "Jadwal ditetapkan"], ["", "", "Penerbitan SK tim", "", "", `05/02/${tahun}`]);
      ws.spliceRows(barisPenanda(ws) + 1, 0, ["", "1.2.3", "Memvalidasi data NBM, PPH dan FSVA", "Keakuratan data", "BA validasi; kertas kerja", `15/03/${tahun}`, "Tidak ada data belum terverifikasi"]);
    });
    const r = await imporTemplat(operatorDkp, dkp, berkas, klien);
    assert.ok(r.ok, JSON.stringify(r));
    const kerja = await dataRencanaKerja(tahun, dkp);
    assert.deepEqual(kerja.rincianPerLangkah.get(k25)!.map((x) => [x.uraian, x.tanggal]), [["Rapat penyusunan jadwal", `${tahun}-01-20`], ["Penerbitan SK tim", `${tahun}-02-05`]]);
    const r1 = kerja.rincianPerLangkah.get(k25)![0]!;
    assert.deepEqual([r1.kode, r1.variabel, r1.sumberBukti, r1.target], ["1.1.1", "Ketersediaan jadwal", "Jadwal penyusunan; notulen", "Jadwal ditetapkan"]);
    assert.equal(kerja.kegiatan.length, 1);
    assert.equal(kerja.kegiatan[0]!.status, "draf");
    assert.equal(kerja.kegiatan[0]!.batas, `${tahun}-03-15`);

    // Unduhan berikutnya memuat rincian dan kegiatan (dengan ID), dan unggah ulang tanpa perubahan tidak menggandakan apa pun.
    const isi = (await dataTemplat(dkp, "DKP", hariIni))!;
    const d1 = isi.dimensi.find((x) => x.no === 1)!;
    assert.equal(d1.langkah.find((l) => l.id === k25)!.rincian.length, 2);
    assert.equal(d1.kegiatan.length, 1);
    assert.ok((await imporTemplat(operatorDkp, dkp, await buatTemplat(isi), klien)).ok);
    const lagi = await dataRencanaKerja(tahun, dkp);
    assert.equal(lagi.rincianPerLangkah.get(k25)!.length, 2);
    assert.equal(lagi.kegiatan.length, 1);
  });

  test("semua-atau-tidak: satu kesalahan (tanggal melewati batas Instrumen) membatalkan seluruh unggahan", async () => {
    const berkas = await isiTemplat((ws) => {
      const n = barisInstrumen(ws);
      ws.spliceRows(n + 1, 0, ["", "", "Terlambat", "", "", `20/02/${tahun}`]); // batas Instrumen 15 Feb
      ws.spliceRows(barisPenanda(ws) + 1, 0, ["", "1.2.4", "Kegiatan yang tidak boleh tersimpan", "", "", `31/03/${tahun}`, "Target"]);
    });
    const r = await imporTemplat(operatorDkp, dkp, berkas, klien);
    assert.equal(r.ok, false);
    assert.match((r as { galat: { pesan: string }[] }).galat[0]!.pesan, /melewati batas Instrumen/);
    const kerja = await dataRencanaKerja(tahun, dkp);
    assert.equal(kerja.rincianPerLangkah.size, 0);
    assert.equal(kerja.kegiatan.length, 0);
  });

  test("templat bernama OPD pengunduh; templat OPD lain atau tahun lain ditolak tanpa mengubah data", async () => {
    assert.equal(namaBerkasTemplat("Dinas Pertanian", 2027), "Dinas Pertanian - Templat Rencana Aksi KSKK 2027.xlsx");
    const distan = await d.selectFrom("opd").select(["id", "nama"]).where("kode", "=", "distan").executeTakeFirstOrThrow();
    const isi = (await dataTemplat(distan.id, distan.nama, hariIni))!;
    const berkas = await buatTemplat(isi);
    const b = await bacaTemplat(berkas);
    assert.ok(b.pemilik.length > 0 && b.pemilik.every((p) => p.opdId === distan.id && p.opdNama === "Dinas Pertanian" && p.tahun === tahun));

    await imporTemplat(operatorDkp, dkp, await isiTemplat((ws) => { ws.spliceRows(barisInstrumen(ws) + 1, 0, ["", "", "Rincian milik DKP"]); }), klien);
    const tetap = async () => assert.equal((await dataRencanaKerja(tahun, dkp)).rincianPerLangkah.get(k25)![0]!.uraian, "Rincian milik DKP");
    const r = await imporTemplat(operatorDkp, dkp, berkas, klien);
    assert.ok(!r.ok);
    assert.match(r.pesan, /milik Dinas Pertanian, bukan Dinas Ketahanan Pangan/);
    await tetap();

    // Templat lama tanpa penanda tersembunyi dikenali dari nama OPD di baris 2.
    const tanpaTanda = async (data: Uint8Array) => {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(Buffer.from(data) as unknown as ExcelJS.Buffer);
      for (const ws of wb.worksheets) if (ws.name.startsWith("D")) ws.getRow(2).getCell(9).value = null;
      return new Uint8Array(await wb.xlsx.writeBuffer());
    };
    assert.equal((await imporTemplat(operatorDkp, dkp, await tanpaTanda(berkas), klien)).ok, false);
    const milikDkp = (await dataTemplat(dkp, "Dinas Ketahanan Pangan", hariIni))!;
    assert.ok((await imporTemplat(operatorDkp, dkp, await tanpaTanda(await buatTemplat(milikDkp)), klien)).ok);

    const lama = await imporTemplat(operatorDkp, dkp, await buatTemplat({ ...milikDkp, tahun: tahun - 1 }), klien);
    assert.ok(!lama.ok);
    assert.match(lama.pesan, /tahun kerja/);
    await tetap();
  });

  test("baris INSTRUMEN yang terhapus ditolak (rinciannya tidak boleh pindah ke langkah lain)", async () => {
    const berkas = await isiTemplat((ws) => ws.spliceRows(barisInstrumen(ws), 1));
    const r = await imporTemplat(operatorDkp, dkp, berkas, klien);
    assert.equal(r.ok, false);
    assert.match((r as { galat: { pesan: string }[] }).galat.map((g) => g.pesan).join(" "), /Baris INSTRUMEN no\. 25 .* tidak ditemukan/);
  });

  test("kegiatan yang sudah diajukan tidak diubah unggahan; ID asing ditolak", async () => {
    await imporTemplat(operatorDkp, dkp, await isiTemplat((ws) => {
      ws.spliceRows(barisPenanda(ws) + 1, 0, ["", "1.2.3", "Memvalidasi data NBM, PPH dan FSVA", "", "BA validasi", `15/03/${tahun}`, "Data terverifikasi"]);
    }), klien);
    const k = (await dataRencanaKerja(tahun, dkp)).kegiatan[0]!;
    assert.ok((await ajukanKegiatan(operatorDkp, dkp, k.id, klien)).ok);
    const r = await imporTemplat(operatorDkp, dkp, await isiTemplat((ws) => {
      ws.eachRow((row) => { if (row.getCell(9).text === k.id) row.getCell(3).value = "Nama diubah setelah diajukan"; });
    }), klien);
    assert.ok(r.ok);
    assert.match((r as { pesan: string }).pesan, /1 kegiatan dilewati/);
    assert.equal((await dataRencanaKerja(tahun, dkp)).kegiatan[0]!.langkah, "Memvalidasi data NBM, PPH dan FSVA");

    const asing = await imporTemplat(operatorDkp, dkp, await isiTemplat((ws) => {
      ws.spliceRows(barisPenanda(ws) + 1, 0, ["KHUSUS", "", "Kegiatan dengan ID palsu", "", "", `15/03/${tahun}`, "Target", "", "11111111-1111-4111-8111-111111111111"]);
    }), klien);
    assert.equal(asing.ok, false);
  });
});

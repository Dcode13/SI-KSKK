// Tes Koordinator dimensi (KO-01 s.d. KO-05, HK-02) terhadap PostgreSQL sungguhan.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { sql } from "kysely";
import { lewatiTanpaDb, siapkanDbUji } from "../../../../tests/helpers/db";
import { berkasInstrumenUji } from "../../../../tests/helpers/instrumen";
import { AksesDitolak } from "@/core/auth/galat";
import type { CakupanPeran, KodePeran, PenggunaSesi } from "@/core/auth/peran";
import type { Db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { aturPelaksana, buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog } from "@/modules/master/service";
import { bolehPindah, drafMasalah, sebabBermasalah } from "../aturan";
import { dataCatatanOpd, jumlahCatatanBaru, tandaiDibaca } from "../catatan";
import { dataPantauan, dataRegister, dataRekomendasiOpd } from "../data";
import { bacaAsal, skemaMasalah, type InputMasalah } from "../schema";
import { catatRekomendasi, simpanMasalah, ubahStatusMasalah } from "../service";

const klien = { ip: null, userAgent: "tes" };

describe("aturan koordinator (murni)", () => {
  test("KO-01: lewat batas, dikembalikan, nilai < 75", () => {
    const s = (x: Partial<Parameters<typeof sebabBermasalah>[0]>) => sebabBermasalah({ status: null, batas: "2027-02-15", nilai: null, dinilai: true, ...x }, "2027-02-16");
    assert.deepEqual(s({}), ["lewat"]);
    assert.deepEqual(s({ batas: "2027-02-16" }), [], "hari batas belum lewat");
    assert.deepEqual(s({ batas: null }), []);
    assert.deepEqual(s({ status: "diajukan" }), [], "sudah dikirim, menunggu Tim");
    assert.deepEqual(s({ status: "dikembalikan" }), ["lewat", "dikembalikan"]);
    assert.deepEqual(s({ status: "dikembalikan", batas: "2027-03-01" }), ["dikembalikan"]);
    assert.deepEqual(s({ status: "terverifikasi", nilai: 50 }), ["nilai_rendah"]);
    assert.deepEqual(s({ status: "terverifikasi", nilai: 75 }), []);
    assert.deepEqual(s({ status: "terverifikasi", nilai: 0, dinilai: false }), [], "kegiatan khusus tidak dinilai");
  });
  test("KO-05: isian awal dari langkah", () => {
    const d = drafMasalah({ kode: "25", langkah: "Penetapan SK", kejadianLabel: null, opdNama: "Dinas X", sebab: ["lewat"], batas: "2027-02-15", nilai: null, catatanKembali: null });
    assert.equal(d.judul, "25. Penetapan SK");
    assert.match(d.penyebab, /^Dinas X: Belum dikirim, melewati batas 15 Feb 2027/);
  });
  test("KO-04: perpindahan status", () => {
    assert.ok(bolehPindah("terbuka", "dalam_penanganan") && bolehPindah("dalam_penanganan", "selesai") && bolehPindah("selesai", "dalam_penanganan"));
    assert.ok(!bolehPindah("terbuka", "selesai") && !bolehPindah("selesai", "terbuka"));
  });
  test("skema: OPD wajib, tanggal mustahil ditolak, alamat asal", () => {
    const o = "11111111-1111-4111-8111-111111111111";
    const dasar = { id: "", dimensiNo: "1", judul: "Judul uji", opdIds: [o, o], penyebab: "Sebab uji", tindakLanjut: "", penanggungJawab: "", tenggat: "", lintasSektor: false, asal: "" };
    assert.deepEqual(skemaMasalah.parse(dasar).opdIds, [o]);
    assert.equal(skemaMasalah.safeParse({ ...dasar, opdIds: [] }).success, false);
    assert.equal(skemaMasalah.safeParse({ ...dasar, tenggat: "2027-02-30" }).success, false);
    assert.deepEqual(bacaAsal(`${o}:${o}:2`), { opdId: o, kunci: o, ke: 2 });
    assert.equal(bacaAsal("sembarang"), null);
  });
});

describe("koordinator (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let bappeda: PenggunaSesi; // koordinator D1 dan D9
  let pbj: PenggunaSesi; // koordinator D3
  let operator: PenggunaSesi;
  let dkp: string;
  let k1: string;
  const hariIni = hariIniWita();
  const tahun = Number(hariIni.slice(0, 4)) + 1;

  async function sesi(username: string, peran: KodePeran): Promise<PenggunaSesi> {
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", username).executeTakeFirstOrThrow();
    const baris = await d.selectFrom("peran_pengguna as pp").leftJoin("opd as o", "o.id", "pp.opd_id").select(["pp.peran", "pp.opd_id", "o.nama as opd_nama", "pp.dimensi_no"]).where("pp.pengguna_id", "=", p.id).execute();
    const semuaPeran: CakupanPeran[] = baris.map((b) => ({ peran: b.peran, opdId: b.opd_id, opdNama: b.opd_nama, dimensiNo: b.dimensi_no }));
    return { sesiId: "00000000-0000-0000-0000-000000000000", ...p, wajibGantiSandi: false, peranAktif: peran, semuaPeran };
  }
  const isi = (x: Partial<InputMasalah> = {}): InputMasalah => ({ id: null, dimensiNo: 1, judul: "Data sektoral terlambat", opdIds: [dkp], penyebab: "Belum ada tim data", tindakLanjut: null, penanggungJawab: null, tenggat: null, lintasSektor: false, asal: null, ...x });
  const rencana = { tindakLanjut: "Bentuk tim data", penanggungJawab: "Kepala Bappeda", tenggat: `${tahun}-03-01` };

  before(async () => {
    d = await siapkanDbUji();
    const sekretariat = await sesi("sekretariat", "sekretariat");
    bappeda = await sesi("kepala.bappeda", "koordinator");
    pbj = await sesi("koordinator.pbj", "koordinator");
    operator = await sesi("operator.dkp", "operator");
    dkp = operator.semuaPeran[0]!.opdId!;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("koordinator") }, klien);
    assert.ok(v.ok);
    await tetapkanKatalog(sekretariat, v.versiId, klien);
    await buatPeriode(sekretariat, tahun, klien);
    assert.ok((await mulaiPeriode(sekretariat, tahun, klien)).ok);
    k1 = (await d.selectFrom("katalog_langkah").select("id").where("versi_id", "=", v.versiId).orderBy("dimensi_no").orderBy("urutan").executeTakeFirstOrThrow()).id;
    await aturPelaksana(sekretariat, { versiId: v.versiId, dimensiNo: 1, baris: [{ id: k1, pelaksana: "semua_opd", opd: [] }] }, klien);
  });
  after(async () => {
    await d?.destroy();
  });
  beforeEach(async () => {
    await sql`TRUNCATE rekomendasi_langkah, riwayat_masalah, masalah_opd, masalah CASCADE`.execute(d);
  });

  test("pantauan: hanya dimensi cakupan; langkah lewat batas tampil per OPD; OPD dipilih menampilkan semua langkahnya", async () => {
    const jauh = `${tahun}-12-31`;
    const x = await dataPantauan(bappeda, { dimensi: 1, opd: null, buka: null }, jauh);
    assert.ok(x.periode);
    assert.deepEqual(x.cakupan.map((c) => c.no), [1, 9]);
    assert.ok(x.jumlah.lewat > 0 && x.tampil.every((t) => t.sebab.includes("lewat")));
    assert.ok(x.tampil.some((t) => t.opdId === dkp && t.kunci === k1));
    assert.equal(x.terbanyak[0]!.jumlah, x.perOpd.length);
    // Meminta dimensi di luar cakupan jatuh ke dimensi sendiri.
    const y = await dataPantauan(bappeda, { dimensi: 3, opd: null, buka: null }, hariIni);
    assert.ok(y.periode && y.dimensi.no === 1 && y.jumlah.bermasalah === 0);
    const z = await dataPantauan(bappeda, { dimensi: 1, opd: dkp, buka: `${dkp}:${k1}:1` }, hariIni);
    assert.ok(z.periode && z.tampil.length > 0 && z.tampil.every((t) => t.opdId === dkp) && z.buka?.kunci === k1);
    await assert.rejects(dataPantauan(operator, { dimensi: 1, opd: null, buka: null }, hariIni), AksesDitolak);
  });

  test("KO-02: rekomendasi tersimpan sebagai riwayat, terlihat per OPD, hanya di dimensinya, dan tidak bisa diubah", async () => {
    assert.ok((await catatRekomendasi(bappeda, { opdId: dkp, kunci: k1, isi: "Segera bentuk tim data." }, klien)).ok);
    assert.ok((await catatRekomendasi(bappeda, { opdId: dkp, kunci: k1, isi: "Libatkan Dinas Kominfo." }, klien)).ok);
    assert.deepEqual((await dataRekomendasiOpd(tahun, dkp)).get(k1)!.map((r) => r.isi), ["Libatkan Dinas Kominfo.", "Segera bentuk tim data."]);
    const lain = await d.selectFrom("opd").select("id").where("kode", "=", "dinkes").executeTakeFirstOrThrow();
    assert.equal((await dataRekomendasiOpd(tahun, lain.id)).size, 0);
    await assert.rejects(catatRekomendasi(pbj, { opdId: dkp, kunci: k1, isi: "Bukan dimensi saya." }, klien), AksesDitolak);
    await assert.rejects(catatRekomendasi(operator, { opdId: dkp, kunci: k1, isi: "Bukan koordinator." }, klien), AksesDitolak);
    assert.equal((await catatRekomendasi(bappeda, { opdId: dkp, kunci: "11111111-1111-4111-8111-111111111111", isi: "Langkah tidak ada." }, klien)).ok, false);
    await assert.rejects(d.updateTable("rekomendasi_langkah").set({ isi: "diubah diam-diam" }).execute(), /hanya boleh ditambah/);
  });

  test("KO-04: catat → lengkapi rencana → tangani → selesai → buka lagi, dengan riwayat", async () => {
    const r = await simpanMasalah(bappeda, isi(), klien);
    assert.ok(r.ok);
    const id = r.id;
    assert.match((await ubahStatusMasalah(bappeda, { id, ke: "dalam_penanganan", catatan: null }, klien)).pesan, /tindak lanjut, penanggung jawab/);
    assert.equal((await ubahStatusMasalah(bappeda, { id, ke: "selesai", catatan: "Langsung selesai saja." }, klien)).ok, false);
    assert.ok((await simpanMasalah(bappeda, isi({ id, ...rencana }), klien)).ok);
    assert.ok((await ubahStatusMasalah(bappeda, { id, ke: "dalam_penanganan", catatan: null }, klien)).ok);
    assert.equal((await simpanMasalah(bappeda, isi({ id }), klien)).ok, false, "rencana tidak boleh dikosongkan saat ditangani");
    assert.equal((await ubahStatusMasalah(bappeda, { id, ke: "selesai", catatan: "ok" }, klien)).ok, false);
    assert.ok((await ubahStatusMasalah(bappeda, { id, ke: "selesai", catatan: "Tim data terbentuk dengan SK." }, klien)).ok);
    assert.equal((await simpanMasalah(bappeda, isi({ id, ...rencana }), klien)).ok, false, "yang selesai terkunci");
    assert.ok((await ubahStatusMasalah(bappeda, { id, ke: "dalam_penanganan", catatan: "SK belum ditandatangani." }, klien)).ok);
    const x = await dataRegister(bappeda, { dimensi: 1, buka: id, asal: null }, `${tahun}-03-02`);
    assert.ok(x.periode);
    assert.equal(x.dibuka!.status, "dalam_penanganan");
    assert.equal(x.dibuka!.lewatTenggat, true);
    assert.deepEqual(x.riwayat.map((h) => h.aksi), ["buka-lagi", "selesai", "tangani", "ubah", "catat"]);
  });

  test("KO-05: catat dari langkah bermasalah; langkah yang sama tidak dicatat dua kali selama belum selesai", async () => {
    const asal = `${dkp}:${k1}:1`;
    const x = await dataRegister(bappeda, { dimensi: 1, buka: null, asal }, `${tahun}-12-31`);
    assert.ok(x.periode && x.awal);
    assert.equal(x.awal.opdId, dkp);
    assert.match(x.awal.penyebab, /melewati batas/);
    const r = await simpanMasalah(bappeda, isi({ asal, ...rencana }), klien);
    assert.ok(r.ok);
    assert.match((await simpanMasalah(bappeda, isi({ asal }), klien)).pesan, /sudah punya masalah/);
    const p = await dataPantauan(bappeda, { dimensi: 1, opd: null, buka: asal }, hariIni);
    assert.ok(p.periode && p.buka?.masalahId === r.id);
    await ubahStatusMasalah(bappeda, { id: r.id, ke: "dalam_penanganan", catatan: null }, klien);
    await ubahStatusMasalah(bappeda, { id: r.id, ke: "selesai", catatan: "Sudah ditangani tuntas." }, klien);
    assert.ok((await simpanMasalah(bappeda, isi({ asal }), klien)).ok);
    assert.equal((await ubahStatusMasalah(bappeda, { id: r.id, ke: "dalam_penanganan", catatan: "Dibuka lagi padahal ada yang baru." }, klien)).ok, false);
    assert.equal((await simpanMasalah(bappeda, isi({ dimensiNo: 9, asal }), klien)).ok, false, "langkah asal harus di dimensi itu");
  });

  test("catatan OPD: angka belum dibaca per akun, hilang saat dibuka, muncul lagi bila isi berubah", async () => {
    const kepala = await sesi("kepala.dkp", "kepala_opd");
    const lihat = async (u: PenggunaSesi) => { const x = await dataCatatanOpd(u, hariIni); assert.ok(x.periode); return x; };
    const r = await simpanMasalah(bappeda, isi(), klien);
    assert.ok(r.ok);
    assert.ok((await catatRekomendasi(bappeda, { opdId: dkp, kunci: k1, isi: "Segera bentuk tim data." }, klien)).ok);
    assert.equal(await jumlahCatatanBaru(operator), 2);
    const m = (await lihat(operator)).masalah[0]!;
    assert.equal(m.tanda, "baru");

    await tandaiDibaca(operator, [{ jenis: "masalah", id: r.id, versi: m.versi }]);
    assert.equal(await jumlahCatatanBaru(operator), 1, "membuka satu catatan hanya mengurangi satu");
    assert.equal(await jumlahCatatanBaru(kepala), 2, "dihitung per akun");
    assert.equal((await lihat(operator)).masalah[0]!.tanda, null);

    // Disimpan tanpa perubahan yang dilihat OPD: tanda tidak muncul lagi. Isi berubah: muncul.
    assert.ok((await simpanMasalah(bappeda, isi({ id: r.id, lintasSektor: true }), klien)).ok);
    assert.equal(await jumlahCatatanBaru(operator), 1);
    assert.ok((await simpanMasalah(bappeda, isi({ id: r.id, ...rencana }), klien)).ok);
    assert.equal(await jumlahCatatanBaru(operator), 2);
    assert.equal((await lihat(operator)).masalah[0]!.tanda, "diperbarui");
    // Menandai versi lama tidak menutupi perubahan yang belum dilihat.
    await tandaiDibaca(operator, [{ jenis: "masalah", id: r.id, versi: 1 }]);
    assert.equal(await jumlahCatatanBaru(operator), 2);

    const pembaca = async () => { const x = await dataRegister(bappeda, { dimensi: 1, buka: r.id, asal: null }, hariIni); assert.ok(x.periode); return new Map(x.pembaca.map((p) => [p.nama, p.dibaca !== null])); };
    assert.equal((await pembaca()).get(operator.nama), false, "versi terbaru belum dibaca");
    await tandaiDibaca(operator, [{ jenis: "masalah", id: r.id, versi: (await lihat(operator)).masalah[0]!.versi }]);
    assert.equal((await pembaca()).get(operator.nama), true);
    assert.equal((await pembaca()).get(kepala.nama), false);

    // Perubahan status juga memunculkan tanda.
    await ubahStatusMasalah(bappeda, { id: r.id, ke: "dalam_penanganan", catatan: null }, klien);
    assert.equal(await jumlahCatatanBaru(operator), 2);
  });

  test("catatan OPD: OPD lain tidak melihat dan tidak bisa menandai; peran Tim ditolak", async () => {
    const r = await simpanMasalah(bappeda, isi(), klien);
    assert.ok(r.ok);
    const opdBappeda = await sesi("kepala.bappeda", "kepala_opd");
    assert.equal(await jumlahCatatanBaru(opdBappeda), 0);
    await tandaiDibaca(opdBappeda, [{ jenis: "masalah", id: r.id, versi: 1 }]);
    assert.equal((await d.selectFrom("catatan_dibaca").selectAll().execute()).length, 0);
    await assert.rejects(jumlahCatatanBaru(bappeda), AksesDitolak);
    await assert.rejects(dataCatatanOpd(pbj, hariIni), AksesDitolak);
  });

  test("HK-02: koordinator lain tidak bisa melihat, mengubah, atau memindahkan masalah dimensi ini", async () => {
    const r = await simpanMasalah(bappeda, isi(rencana), klien);
    assert.ok(r.ok);
    await assert.rejects(simpanMasalah(pbj, isi(), klien), AksesDitolak);
    await assert.rejects(simpanMasalah(pbj, isi({ id: r.id, dimensiNo: 3 }), klien), AksesDitolak);
    await assert.rejects(ubahStatusMasalah(pbj, { id: r.id, ke: "dalam_penanganan", catatan: null }, klien), AksesDitolak);
    const x = await dataRegister(pbj, { dimensi: 1, buka: r.id, asal: null }, hariIni);
    assert.ok(x.periode && x.dimensi === 3 && x.masalah.length === 0 && x.dibuka === null);
    const kepala = await sesi("kepala.bappeda", "kepala_opd");
    await assert.rejects(dataRegister(kepala, { dimensi: 1, buka: null, asal: null }, hariIni), AksesDitolak);
  });
});

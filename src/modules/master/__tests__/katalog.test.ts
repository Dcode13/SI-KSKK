// Tes integrasi katalog dan periode terhadap PostgreSQL sungguhan (database *_test).
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { lewatiTanpaDb, siapkanDbUji } from "../../../../tests/helpers/db";
import { dataPeristiwa } from "../data";
import { berkasInstrumenUji } from "../../../../tests/helpers/instrumen";
import { AksesDitolak } from "@/core/auth/galat";
import type { KodePeran, PenggunaSesi } from "@/core/auth/peran";
import type { Db } from "@/core/db";
import { aturPelaksana, buatPeriode, catatPeristiwa, hapusKatalogDraf, hapusPeristiwa, imporKatalog, mulaiPeriode, tetapkanKatalog, tutupPeriode } from "../service";

const klien = { ip: "10.0.0.2", userAgent: "tes" };

describe("katalog dan periode (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let sekretariat: PenggunaSesi;
  const sebagai = (peran: KodePeran): PenggunaSesi => ({ ...sekretariat, peranAktif: peran });

  before(async () => {
    d = await siapkanDbUji();
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", "sekretariat").executeTakeFirstOrThrow();
    sekretariat = {
      sesiId: "00000000-0000-0000-0000-000000000000", id: p.id, username: p.username, nip: p.nip, nama: p.nama, jabatan: p.jabatan,
      wajibGantiSandi: false, peranAktif: "sekretariat", semuaPeran: [{ peran: "sekretariat", opdId: null, opdNama: null, dimensiNo: null }],
    };
  });
  after(async () => {
    await d?.destroy();
  });
  beforeEach(async () => {
    await d.deleteFrom("periode").execute();
    await d.deleteFrom("katalog_versi").execute();
  });

  const impor = async (penanda: string, nama = `Instrumen ${penanda}`) =>
    imporKatalog(sekretariat, { nama, dasarHukum: null, berkasNama: `instrumen-${penanda}.xlsx`, data: await berkasInstrumenUji(penanda) }, klien);

  test("impor menyimpan draf: subbab, langkah, dan aturan batas hasil uraian", async () => {
    const r = await impor("a");
    assert.ok(r.ok);
    const v = await d.selectFrom("katalog_versi").selectAll().where("id", "=", r.versiId).executeTakeFirstOrThrow();
    assert.equal(v.status, "draf");
    assert.equal(v.diimpor_oleh, sekretariat.id);
    const langkah = await d.selectFrom("katalog_langkah").selectAll().where("versi_id", "=", r.versiId).orderBy("dimensi_no").orderBy("urutan").execute();
    assert.deepEqual(langkah.map((l) => [l.dimensi_no, l.no_asli, l.jenis_batas]), [[1, "25", "tanggal_ta"], [1, "26", "belum_dipetakan"], [9, "8", "tanggal_ta"]]);
    assert.deepEqual(langkah[0]!.aturan_batas, { jenis: "tanggal_ta", tenggat: [{ hari: 15, bulan: 2, ta: 1 }] });
    assert.equal(langkah[0]!.pelaksana, "belum_ditentukan");
    const subbab = await d.selectFrom("katalog_subbab").select(["dimensi_no", "kode", "judul"]).where("versi_id", "=", r.versiId).orderBy("dimensi_no").execute();
    assert.deepEqual(subbab, [{ dimensi_no: 1, kode: "D", judul: "Renja PD & Perubahan" }, { dimensi_no: 9, kode: "C", judul: "LKPD" }]);
    const audit = await d.selectFrom("log_audit").select("aksi").where("entitas_id", "=", r.versiId).execute();
    assert.deepEqual(audit.map((a) => a.aksi), ["master.impor-katalog"]);
  });

  test("berkas yang sama persis ditolak; berkas bukan Excel ditolak tanpa menyimpan apa pun", async () => {
    assert.ok((await impor("a")).ok);
    const ulang = await impor("a", "Nama lain");
    assert.equal(ulang.ok, false);
    assert.match(!ulang.ok ? ulang.pesan : "", /sudah diimpor sebagai "Instrumen a"/);
    const rusak = await imporKatalog(sekretariat, { nama: "Rusak", dasarHukum: null, berkasNama: "x.xlsx", data: new TextEncoder().encode("bukan excel") }, klien);
    assert.equal(rusak.ok, false);
    const n = await d.selectFrom("katalog_versi").select((e) => e.fn.countAll<string>().as("n")).executeTakeFirstOrThrow();
    assert.equal(Number(n.n), 1);
  });

  test("menetapkan versi baru mengarsipkan yang lama; versi berlaku tidak bisa dihapus", async () => {
    const a = await impor("a");
    const b = await impor("b");
    assert.ok(a.ok && b.ok);
    assert.ok((await tetapkanKatalog(sekretariat, a.versiId, klien)).ok);
    assert.ok((await tetapkanKatalog(sekretariat, b.versiId, klien)).ok);
    const st = await d.selectFrom("katalog_versi").select(["id", "status"]).execute();
    assert.equal(st.find((x) => x.id === a.versiId)?.status, "arsip");
    assert.equal(st.find((x) => x.id === b.versiId)?.status, "berlaku");
    assert.equal((await tetapkanKatalog(sekretariat, b.versiId, klien)).ok, false);
    assert.equal((await hapusKatalogDraf(sekretariat, b.versiId, klien)).ok, false);
  });

  test("draf bisa dihapus beserta subbab dan langkahnya", async () => {
    const a = await impor("a");
    assert.ok(a.ok);
    assert.ok((await hapusKatalogDraf(sekretariat, a.versiId, klien)).ok);
    const n = await d.selectFrom("katalog_langkah").select((e) => e.fn.countAll<string>().as("n")).executeTakeFirstOrThrow();
    assert.equal(Number(n.n), 0);
  });

  test("periode: butuh katalog berlaku untuk dimulai, terikat ke katalog itu, dan hanya satu yang berjalan", async () => {
    assert.ok((await buatPeriode(sekretariat, 2027, klien)).ok);
    assert.equal((await buatPeriode(sekretariat, 2027, klien)).ok, false);
    const tanpaKatalog = await mulaiPeriode(sekretariat, 2027, klien);
    assert.equal(tanpaKatalog.ok, false);

    const a = await impor("a");
    assert.ok(a.ok);
    await tetapkanKatalog(sekretariat, a.versiId, klien);
    assert.ok((await mulaiPeriode(sekretariat, 2027, klien)).ok);
    const p = await d.selectFrom("periode").selectAll().where("tahun", "=", 2027).executeTakeFirstOrThrow();
    assert.equal(p.status, "berjalan");
    assert.equal(p.katalog_versi_id, a.versiId);

    assert.ok((await buatPeriode(sekretariat, 2028, klien)).ok);
    const dua = await mulaiPeriode(sekretariat, 2028, klien);
    assert.equal(dua.ok, false);
    assert.match(!dua.ok ? dua.pesan : "", /2027 masih berjalan/);

    assert.ok((await tutupPeriode(sekretariat, 2027, klien)).ok);
    assert.ok((await mulaiPeriode(sekretariat, 2028, klien)).ok);
    // Katalog yang dipakai periode tidak bisa dihapus walau sudah diarsipkan.
    assert.equal((await hapusKatalogDraf(sekretariat, a.versiId, klien)).ok, false);
  });

  test("peran selain Sekretariat ditolak oleh service", async () => {
    for (const peran of ["sekretaris", "ketua", "operator"] as const) {
      await assert.rejects(imporKatalog(sebagai(peran), { nama: "x", dasarHukum: null, berkasNama: "x.xlsx", data: await berkasInstrumenUji(peran) }, klien), AksesDitolak);
      await assert.rejects(buatPeriode(sebagai(peran), 2030, klien), AksesDitolak);
    }
  });
  test("pelaksana: simpan hanya yang berubah, OPD tertentu wajib berisi OPD, trigger membersihkan pemetaan", async () => {
    const a = await impor("a");
    assert.ok(a.ok);
    const l = await d.selectFrom("katalog_langkah").select(["id", "dimensi_no"]).where("versi_id", "=", a.versiId).orderBy("dimensi_no").orderBy("urutan").execute();
    const [renja25, renja26] = [l[0]!.id, l[1]!.id];
    const opd = await d.selectFrom("opd").select(["id", "kode"]).where("kode", "in", ["bappeda", "dkp"]).orderBy("kode").execute();
    const bappeda = opd.find((o) => o.kode === "bappeda")!.id;

    const kosong = await aturPelaksana(sekretariat, { versiId: a.versiId, dimensiNo: 1, baris: [{ id: renja25, pelaksana: "opd_tertentu", opd: [] }] }, klien);
    assert.equal(kosong.ok, false);
    assert.match(!kosong.ok ? kosong.pesan : "", /no\. 25/);

    const r = await aturPelaksana(sekretariat, {
      versiId: a.versiId, dimensiNo: 1,
      baris: [{ id: renja25, pelaksana: "opd_tertentu", opd: [bappeda] }, { id: renja26, pelaksana: "semua_opd", opd: [] }],
    }, klien);
    assert.deepEqual(r, { ok: true, diubah: 2 });
    const peta = await d.selectFrom("katalog_langkah_opd").selectAll().execute();
    assert.deepEqual(peta, [{ langkah_id: renja25, opd_id: bappeda }]);

    // Kirim ulang tanpa perubahan → tidak ada yang disimpan, tidak ada audit baru.
    const ulang = await aturPelaksana(sekretariat, {
      versiId: a.versiId, dimensiNo: 1,
      baris: [{ id: renja25, pelaksana: "opd_tertentu", opd: [bappeda] }, { id: renja26, pelaksana: "semua_opd", opd: [] }],
    }, klien);
    assert.deepEqual(ulang, { ok: true, diubah: 0 });
    const audit = await d.selectFrom("log_audit").select("aksi").where("aksi", "=", "master.atur-pelaksana").execute();
    assert.equal(audit.length, 1);

    // Pindah ke kabupaten: pemetaan OPD dihapus oleh trigger.
    assert.ok((await aturPelaksana(sekretariat, { versiId: a.versiId, dimensiNo: 1, baris: [{ id: renja25, pelaksana: "kabupaten", opd: [bappeda] }] }, klien)).ok);
    assert.equal((await d.selectFrom("katalog_langkah_opd").selectAll().execute()).length, 0);
    // Database menolak pemetaan OPD untuk langkah yang bukan opd_tertentu.
    await assert.rejects(d.insertInto("katalog_langkah_opd").values({ langkah_id: renja26, opd_id: bappeda }).execute());

    // Langkah dimensi lain ditolak.
    const salahDim = await aturPelaksana(sekretariat, { versiId: a.versiId, dimensiNo: 9, baris: [{ id: renja25, pelaksana: "semua_opd", opd: [] }] }, klien);
    assert.equal(salahDim.ok, false);
  });

  test("pelaksana: katalog arsip tidak bisa diubah", async () => {
    const a = await impor("a");
    const b = await impor("b");
    assert.ok(a.ok && b.ok);
    await tetapkanKatalog(sekretariat, a.versiId, klien);
    await tetapkanKatalog(sekretariat, b.versiId, klien);
    const l = await d.selectFrom("katalog_langkah").select("id").where("versi_id", "=", a.versiId).where("dimensi_no", "=", 1).executeTakeFirstOrThrow();
    const r = await aturPelaksana(sekretariat, { versiId: a.versiId, dimensiNo: 1, baris: [{ id: l.id, pelaksana: "semua_opd", opd: [] }] }, klien);
    assert.equal(r.ok, false);
  });
  test("pelaksana: katalog periode berjalan tetap bisa diatur walau sudah arsip karena versi baru ditetapkan", async () => {
    const a = await impor("a");
    const b = await impor("b");
    assert.ok(a.ok && b.ok);
    await tetapkanKatalog(sekretariat, a.versiId, klien);
    assert.ok((await buatPeriode(sekretariat, 2027, klien)).ok);
    assert.ok((await mulaiPeriode(sekretariat, 2027, klien)).ok);
    await tetapkanKatalog(sekretariat, b.versiId, klien); // versi a menjadi arsip
    const st = await d.selectFrom("katalog_versi").select("status").where("id", "=", a.versiId).executeTakeFirstOrThrow();
    assert.equal(st.status, "arsip");
    const l = await d.selectFrom("katalog_langkah").select("id").where("versi_id", "=", a.versiId).where("dimensi_no", "=", 1).executeTakeFirstOrThrow();
    assert.ok((await aturPelaksana(sekretariat, { versiId: a.versiId, dimensiNo: 1, baris: [{ id: l.id, pelaksana: "semua_opd", opd: [] }] }, klien)).ok);
    // Setelah periode ditutup, katalog arsip itu terkunci.
    assert.ok((await tutupPeriode(sekretariat, 2027, klien)).ok);
    assert.equal((await aturPelaksana(sekretariat, { versiId: a.versiId, dimensiNo: 1, baris: [{ id: l.id, pelaksana: "kabupaten", opd: [] }] }, klien)).ok, false);
  });
  test("peristiwa kabupaten: catat, tolak ganda dan kunci asing, hapus, hanya Sekretariat", async () => {
    await d.deleteFrom("peristiwa").execute();
    assert.ok((await catatPeristiwa(sekretariat, { kunci: "kdh_dilantik", tanggal: "2025-06-20", catatan: "Pelantikan Bupati" }, klien)).ok);
    const ganda = await catatPeristiwa(sekretariat, { kunci: "kdh_dilantik", tanggal: "2025-06-20", catatan: null }, klien);
    assert.match(!ganda.ok ? ganda.pesan : "", /sudah tercatat/);
    assert.equal((await catatPeristiwa(sekretariat, { kunci: "lhp_diterima", tanggal: "2025-06-20", catatan: null }, klien)).ok, false);
    assert.deepEqual(await dataPeristiwa(), { kdh_dilantik: ["2025-06-20"] });
    await assert.rejects(catatPeristiwa(sebagai("operator"), { kunci: "kdh_dilantik", tanggal: "2030-01-01", catatan: null }, klien), AksesDitolak);
    const e = await d.selectFrom("peristiwa").select("id").executeTakeFirstOrThrow();
    assert.ok((await hapusPeristiwa(sekretariat, e.id, klien)).ok);
    assert.deepEqual(await dataPeristiwa(), {});
    const audit = await d.selectFrom("log_audit").select("aksi").where("aksi", "in", ["master.catat-peristiwa", "master.hapus-peristiwa"]).execute();
    assert.equal(audit.length, 2);
  });
});

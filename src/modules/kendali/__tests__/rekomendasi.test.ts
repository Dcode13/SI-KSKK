// Tes rekomendasi ke Bupati melalui Sekda (HK-01, KO-08, KO-09, KM-01 s.d. KM-08; keputusan 0008).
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
import { simpanMasalah } from "@/modules/koordinator/service";
import { buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog } from "@/modules/master/service";
import { berkasUntukDiunduh } from "@/modules/penilaian";
import { aksiTersedia, ATURAN, labelStatus, type AksiRekomendasi, type StatusRekomendasi } from "../aturan";
import { dataRekomendasiBupati, jumlahRekomendasiPerlu, lampiranRekomendasi } from "../data";
import type { InputKirim } from "../schema";
import { kirimRekomendasi, tandaiDilihat, tindakRekomendasi } from "../service";

const klien = { ip: null, userAgent: "tes" };
const PDF = { nama: "kajian.pdf", isi: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]) };
const TANPA = { buka: null, masalah: null };

describe("aturan alur (murni)", () => {
  test("HK-01: satu-satunya jalan ke Pengarah adalah Ketua meneruskan", () => {
    const keBupati = (Object.keys(ATURAN) as AksiRekomendasi[]).filter((a) => ATURAN[a].ke === "di_pengarah");
    assert.deepEqual(keBupati, ["teruskan"]);
    assert.equal(ATURAN.teruskan.peran, "ketua");
    assert.equal(ATURAN["kirim-kajian"].ke, "di_ketua", "hasil kajian juga lewat Sekda");
  });
  test("tindakan per peran dan status; status akhir tidak punya tindakan", () => {
    const a = (p: KodePeran, status: StatusRekomendasi, pernahDiteruskan = false) => aksiTersedia(p, { status, pernahDiteruskan });
    assert.deepEqual(a("ketua", "di_ketua"), ["teruskan", "rapat", "tindak-koordinator", "arsip"]);
    assert.deepEqual(a("ketua", "dirapatkan"), ["teruskan", "tindak-koordinator", "arsip"]);
    assert.deepEqual(a("pengarah", "di_pengarah"), ["setuju", "setuju-catatan", "kajian", "tolak"]);
    assert.deepEqual(a("koordinator", "di_ketua"), ["tarik"]);
    assert.deepEqual(a("koordinator", "di_ketua", true), [], "yang sudah sampai ke Bupati tidak bisa ditarik");
    for (const s of ["diputuskan", "diarsipkan", "ditarik"] as const) for (const p of ["koordinator", "ketua", "pengarah"] as const) assert.deepEqual(a(p, s), []);
    assert.equal(labelStatus("diputuskan", "setuju_catatan"), "Disetujui Bupati dengan catatan");
  });
});

describe("rekomendasi ke Bupati (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
  let bappeda: PenggunaSesi, pbj: PenggunaSesi, ketua: PenggunaSesi, bupati: PenggunaSesi, sekretariat: PenggunaSesi, operator: PenggunaSesi;

  async function sesi(username: string, peran: KodePeran): Promise<PenggunaSesi> {
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", username).executeTakeFirstOrThrow();
    const baris = await d.selectFrom("peran_pengguna as pp").leftJoin("opd as o", "o.id", "pp.opd_id").select(["pp.peran", "pp.opd_id", "o.nama as opd_nama", "pp.dimensi_no"]).where("pp.pengguna_id", "=", p.id).execute();
    const semuaPeran: CakupanPeran[] = baris.map((b) => ({ peran: b.peran, opdId: b.opd_id, opdNama: b.opd_nama, dimensiNo: b.dimensi_no }));
    return { sesiId: "00000000-0000-0000-0000-000000000000", ...p, wajibGantiSandi: false, peranAktif: peran, semuaPeran };
  }
  const isi = (x: Partial<InputKirim> = {}): InputKirim => ({ dimensiNo: 1, isu: "Data sektoral belum satu pintu", usulan: "Tetapkan walidata melalui SK Bupati.", urgensi: "segera", masalahId: null, ...x });
  const kirim = async (x: Partial<InputKirim> = {}, berkas: typeof PDF | null = null) => { const r = await kirimRekomendasi(bappeda, isi(x), berkas, klien); assert.ok(r.ok, JSON.stringify(r)); return r.id; };
  const lihat = async (u: PenggunaSesi, buka: string | null = null) => { const x = await dataRekomendasiBupati(u, { buka, masalah: null }); assert.ok(x.periode); return x; };
  const versi = async (id: string) => (await d.selectFrom("rekomendasi_bupati").select("versi").where("id", "=", id).executeTakeFirstOrThrow()).versi;
  const tindak = async (u: PenggunaSesi, id: string, aksi: AksiRekomendasi, catatan: string | null = "Catatan yang cukup panjang.", berkas: typeof PDF | null = null) => tindakRekomendasi(u, { id, versi: await versi(id), aksi, catatan }, berkas, klien);

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-kendali-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    sekretariat = await sesi("sekretariat", "sekretariat");
    bappeda = await sesi("kepala.bappeda", "koordinator");
    pbj = await sesi("koordinator.pbj", "koordinator");
    ketua = await sesi("ketua", "ketua");
    bupati = await sesi("bupati", "pengarah");
    operator = await sesi("operator.dkp", "operator");
    const tahun = Number(hariIniWita().slice(0, 4)) + 1;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("kendali") }, klien);
    assert.ok(v.ok);
    await tetapkanKatalog(sekretariat, v.versiId, klien);
    await buatPeriode(sekretariat, tahun, klien);
    assert.ok((await mulaiPeriode(sekretariat, tahun, klien)).ok);
  });
  after(async () => {
    await d?.destroy();
    rmSync(folder, { recursive: true, force: true });
  });
  beforeEach(async () => {
    await sql`TRUNCATE jejak_rekomendasi, rekomendasi_bupati CASCADE`.execute(d);
  });

  test("alur penuh: Koordinator → Sekda → Bupati; Bupati tidak melihat sebelum diteruskan", async () => {
    const id = await kirim();
    assert.equal((await lihat(ketua)).rekomendasi[0]!.perlu, true);
    assert.equal((await lihat(bupati)).rekomendasi.length, 0);
    assert.deepEqual([await jumlahRekomendasiPerlu(ketua), await jumlahRekomendasiPerlu(bupati), await jumlahRekomendasiPerlu(bappeda)], [1, 0, 0]);
    // Melompati Sekda: ditolak sebagai tidak ditemukan, karena memang belum sampai ke Bupati.
    assert.equal((await tindak(bupati, id, "setuju")).ok, false);

    assert.ok((await tindak(ketua, id, "teruskan", null)).ok);
    assert.deepEqual([await jumlahRekomendasiPerlu(ketua), await jumlahRekomendasiPerlu(bupati), await jumlahRekomendasiPerlu(bappeda)], [0, 1, 1]);
    assert.ok((await tindak(bupati, id, "setuju-catatan", "Laksanakan sebelum Maret.")).ok);
    assert.deepEqual([await jumlahRekomendasiPerlu(ketua), await jumlahRekomendasiPerlu(bupati)], [1, 0], "keputusan kembali ke Sekda sebagai kabar baru");

    const x = await lihat(bappeda, id);
    assert.equal(x.dibuka!.label, "Disetujui Bupati dengan catatan");
    assert.deepEqual(x.jejak.map((j) => [j.aksi, j.peran, j.catatan]), [["kirim", "koordinator", null], ["teruskan", "ketua", null], ["setuju-catatan", "pengarah", "Laksanakan sebelum Maret."]]);
    await tandaiDilihat(bappeda, id, x.dibuka!.versi);
    await tandaiDilihat(ketua, id, x.dibuka!.versi);
    assert.deepEqual([await jumlahRekomendasiPerlu(bappeda), await jumlahRekomendasiPerlu(ketua)], [0, 0]);
  });

  test("kajian lanjutan: kembali ke Koordinator, lalu naik lagi lewat Sekda", async () => {
    const id = await kirim();
    await tindak(ketua, id, "teruskan");
    assert.equal((await tindak(bupati, id, "kajian", "pendek")).ok, false, "catatan wajib");
    assert.ok((await tindak(bupati, id, "kajian", "Hitung kebutuhan anggarannya.")).ok);
    const x = await lihat(bappeda, id);
    assert.ok(x.dibuka!.perlu);
    assert.deepEqual(x.dibuka!.aksi, ["kirim-kajian"]);
    await assert.rejects(tindak(ketua, id, "kirim-kajian"), AksesDitolak);
    assert.ok((await tindak(bappeda, id, "kirim-kajian", "Kebutuhan anggaran terlampir.", PDF)).ok);
    assert.equal((await lihat(ketua)).rekomendasi[0]!.status, "di_ketua");
    assert.deepEqual((await lihat(bappeda)).rekomendasi[0]!.aksi, [], "tidak bisa ditarik lagi");
    assert.equal((await tindak(bupati, id, "setuju")).ok, false, "menunggu Sekda meneruskan lagi");
    assert.ok((await tindak(ketua, id, "teruskan")).ok);
    assert.ok((await tindak(bupati, id, "setuju", null)).ok);
  });

  test("Sekda: rapat dulu lalu teruskan; arsip wajib alasan; keputusan atas versi lama ditolak", async () => {
    const id = await kirim();
    const lama = await versi(id);
    assert.ok((await tindak(ketua, id, "rapat", null)).ok);
    const basi = await tindakRekomendasi(ketua, { id, versi: lama, aksi: "teruskan", catatan: null }, null, klien);
    assert.ok(!basi.ok && /baru saja berubah/.test(basi.pesan));
    assert.equal((await tindak(ketua, id, "rapat")).ok, false);
    assert.ok((await tindak(ketua, id, "teruskan", null)).ok);
    const lain = await kirim({ isu: "Isu kedua" });
    const tolak = await tindak(ketua, lain, "arsip", null);
    assert.ok(!tolak.ok && tolak.kolom === "catatan");
    assert.ok((await tindak(ketua, lain, "arsip", "Sudah diatur dalam Perbup.")).ok);
    assert.equal((await tindak(ketua, lain, "teruskan")).ok, false, "arsip adalah akhir");
  });

  test("tarik kembali: hilang dari Sekda; dasar data dibekukan; dari register masalah (KO-09)", async () => {
    const m = await simpanMasalah(bappeda, { id: null, dimensiNo: 1, judul: "Belum ada walidata", opdIds: [operator.semuaPeran[0]!.opdId!], penyebab: "Belum ditetapkan", tindakLanjut: "Terbitkan SK", penanggungJawab: null, tenggat: null, lintasSektor: true, asal: null }, klien);
    assert.ok(m.ok);
    const x = await dataRekomendasiBupati(bappeda, { buka: null, masalah: m.id });
    assert.ok(x.periode && x.awal);
    assert.equal(x.awal.isu, "Belum ada walidata");
    assert.match(x.awal.usulan, /Terbitkan SK/);
    const y = await dataRekomendasiBupati(pbj, { buka: null, masalah: m.id });
    assert.ok(y.periode && y.awal === null, "masalah dimensi lain tidak bocor");
    assert.equal((await kirimRekomendasi(bappeda, isi({ dimensiNo: 9, masalahId: m.id }), null, klien)).ok, false);

    const id = await kirim({ masalahId: m.id });
    assert.equal((await lihat(bappeda, id)).dibuka!.dasar.masalahTerbuka, 1);
    assert.ok((await tindak(bappeda, id, "tarik", null)).ok);
    assert.equal((await lihat(ketua)).rekomendasi.length, 0);
    assert.equal((await tindak(ketua, id, "teruskan")).ok, false);
  });

  test("hak akses: dimensi lain, OPD, dan Sekretariat ditolak; lampiran mengikuti rekomendasinya", async () => {
    await assert.rejects(kirimRekomendasi(pbj, isi(), null, klien), AksesDitolak);
    await assert.rejects(kirimRekomendasi(ketua, isi(), null, klien), AksesDitolak);
    for (const u of [operator, sekretariat]) await assert.rejects(dataRekomendasiBupati(u, TANPA), AksesDitolak);
    const buruk = await kirimRekomendasi(bappeda, isi(), { nama: "x.pdf", isi: new Uint8Array([1, 2, 3]) }, klien);
    assert.ok(!buruk.ok && buruk.kolom === "berkas");

    const id = await kirim({}, PDF);
    const berkas = (await lihat(ketua, id)).jejak[0]!.berkas!.id;
    assert.equal((await lihat(pbj, id)).dibuka, null);
    assert.equal((await tindak(pbj, id, "tarik")).ok, false);
    assert.ok(await lampiranRekomendasi(ketua, berkas));
    for (const u of [bupati, pbj, operator, sekretariat]) {
      assert.equal(await lampiranRekomendasi(u, berkas), null, u.username);
      assert.equal(await berkasUntukDiunduh(u, berkas), null, u.username);
    }
    await tindak(ketua, id, "teruskan");
    assert.ok(await lampiranRekomendasi(bupati, berkas), "setelah diteruskan, Bupati bisa membuka");
  });

  test("database: tidak bisa sampai ke Bupati tanpa diteruskan, dan jejak tidak bisa diubah", async () => {
    const id = await kirim();
    await assert.rejects(d.updateTable("rekomendasi_bupati").set({ status: "di_pengarah" }).where("id", "=", id).execute(), /lewat_ketua/);
    await assert.rejects(d.updateTable("jejak_rekomendasi").set({ catatan: "diubah" }).execute(), /hanya boleh ditambah/);
  });
});

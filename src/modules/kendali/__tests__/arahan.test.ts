// Tes arahan Ketua Tim (KM-07, KM-08, AR-01 s.d. AR-05; keputusan 0009).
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
import { hariIniWita, tambahHari } from "@/core/lib/tanggal";
import { buatPeriode, imporKatalog, mulaiPeriode, tetapkanKatalog } from "@/modules/master/service";
import { aksiArahan, ATURAN_ARAHAN, bacaPenerima, type AksiArahan } from "../arahan-aturan";
import { dataArahan, lampiranArahan, ringkasArahan } from "../arahan-data";
import { buatArahan, tindakArahan } from "../arahan-service";
import { dataRekomendasiBupati } from "../data";
import { skemaArahan, type InputArahan } from "../schema";
import { kirimRekomendasi, tindakRekomendasi } from "../service";

const klien = { ip: null, userAgent: "tes" };
const PDF = { nama: "bukti.pdf", isi: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]) };
const hariIni = hariIniWita();
const besok = tambahHari(hariIni, 1, "hari");

describe("aturan arahan (murni)", () => {
  test("K-6: hanya Ketua yang menutup, dan hanya setelah dilaporkan", () => {
    const selesai = (Object.keys(ATURAN_ARAHAN) as AksiArahan[]).filter((a) => ATURAN_ARAHAN[a].ke === "selesai");
    assert.deepEqual(selesai, ["tutup"]);
    assert.deepEqual([ATURAN_ARAHAN.tutup.pihak, ATURAN_ARAHAN.tutup.dari], ["ketua", ["dilaporkan"]]);
    assert.deepEqual(aksiArahan("penerima", "terbuka"), ["lapor"]);
    assert.deepEqual(aksiArahan("penerima", "dilaporkan"), []);
    assert.deepEqual(aksiArahan("ketua", "terbuka"), ["batalkan"]);
    for (const s of ["selesai", "dibatalkan"] as const) for (const p of ["ketua", "penerima"] as const) assert.deepEqual(aksiArahan(p, s), []);
  });
  test("penerima berupa peran dan cakupan, bukan teks bebas (AR-01)", () => {
    const o = "11111111-1111-4111-8111-111111111111";
    assert.deepEqual(bacaPenerima("koordinator:3"), { penerima: "koordinator", dimensiNo: 3, opdId: null });
    assert.equal(bacaPenerima(`opd:${o}`)!.opdId, o);
    for (const x of ["pengarah", "ketua", "koordinator:0", "koordinator:10", "opd:x", "Pak Budi"]) assert.equal(bacaPenerima(x), null, x);
    const dasar = { judul: "Judul uji", isi: "Isi yang cukup panjang", penerima: ["sekretaris"], tenggat: "2027-01-01", rekomendasiId: "" };
    assert.ok(skemaArahan.safeParse(dasar).success);
    for (const x of [{ tenggat: "" }, { penerima: [] }, { isi: "pendek" }]) assert.equal(skemaArahan.safeParse({ ...dasar, ...x }).success, false);
  });
});

describe("arahan (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let folder: string;
  let ketua: PenggunaSesi, bupati: PenggunaSesi, bappeda: PenggunaSesi, pbj: PenggunaSesi, sekretariat: PenggunaSesi, sekretaris: PenggunaSesi, operator: PenggunaSesi, kepala: PenggunaSesi;
  let dkp: string;

  async function sesi(username: string, peran: KodePeran): Promise<PenggunaSesi> {
    const p = await d.selectFrom("pengguna").select(["id", "username", "nip", "nama", "jabatan"]).where("username", "=", username).executeTakeFirstOrThrow();
    const baris = await d.selectFrom("peran_pengguna as pp").leftJoin("opd as o", "o.id", "pp.opd_id").select(["pp.peran", "pp.opd_id", "o.nama as opd_nama", "pp.dimensi_no"]).where("pp.pengguna_id", "=", p.id).execute();
    const semuaPeran: CakupanPeran[] = baris.map((b) => ({ peran: b.peran, opdId: b.opd_id, opdNama: b.opd_nama, dimensiNo: b.dimensi_no }));
    return { sesiId: "00000000-0000-0000-0000-000000000000", ...p, wajibGantiSandi: false, peranAktif: peran, semuaPeran };
  }
  const isi = (x: Partial<InputArahan> = {}): InputArahan => ({ judul: "Percepat data sektoral", isi: "Kirim data sektoral lengkap.", penerima: [`opd:${dkp}`], tenggat: besok, rekomendasiId: null, ...x });
  const buat = async (x: Partial<InputArahan> = {}, berkas: typeof PDF | null = null) => { const r = await buatArahan(ketua, isi(x), berkas, klien); assert.ok(r.ok, JSON.stringify(r)); return r.id; };
  const lihat = async (u: PenggunaSesi, buka: string | null = null, hari = hariIni) => { const x = await dataArahan(u, { buka, baru: false, rekomendasi: null }, hari); assert.ok(x.periode); return x; };
  const tindak = async (u: PenggunaSesi, id: string, aksi: AksiArahan, catatan: string | null = "Catatan yang cukup panjang.", x: { tenggat?: string; berkas?: typeof PDF } = {}) => {
    const { versi } = await d.selectFrom("arahan").select("versi").where("id", "=", id).executeTakeFirstOrThrow();
    return tindakArahan(u, { id, versi, aksi, catatan, tenggat: x.tenggat ?? null }, x.berkas ?? null, klien);
  };

  before(async () => {
    folder = mkdtempSync(join(tmpdir(), "sikskk-arahan-"));
    process.env.FILE_STORAGE_DIR = folder;
    d = await siapkanDbUji();
    [ketua, bupati, bappeda, pbj, sekretariat, sekretaris, operator, kepala] = await Promise.all([
      sesi("ketua", "ketua"), sesi("bupati", "pengarah"), sesi("kepala.bappeda", "koordinator"), sesi("koordinator.pbj", "koordinator"),
      sesi("sekretariat", "sekretariat"), sesi("sekretaris", "sekretaris"), sesi("operator.dkp", "operator"), sesi("kepala.dkp", "kepala_opd"),
    ]);
    dkp = operator.semuaPeran[0]!.opdId!;
    const tahun = Number(hariIni.slice(0, 4)) + 1;
    const v = await imporKatalog(sekretariat, { nama: "Uji", dasarHukum: null, berkasNama: "u.xlsx", data: await berkasInstrumenUji("arahan") }, klien);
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
    await sql`TRUNCATE jejak_arahan, arahan, jejak_rekomendasi, rekomendasi_bupati CASCADE`.execute(d);
  });

  test("lapor → kembalikan dengan tenggat baru → lapor → tutup; angka menu mengikuti", async () => {
    const id = await buat();
    assert.deepEqual([(await ringkasArahan(operator)).jumlah, (await ringkasArahan(kepala)).jumlah, (await ringkasArahan(ketua)).jumlah], [1, 1, 0]);
    assert.equal((await tindak(ketua, id, "tutup")).ok, false, "belum dilaporkan");
    const pendek = await tindak(operator, id, "lapor", "ok");
    assert.ok(!pendek.ok && pendek.kolom === "catatan");
    assert.ok((await tindak(operator, id, "lapor")).ok);
    assert.deepEqual([(await ringkasArahan(operator)).jumlah, (await ringkasArahan(ketua)).jumlah], [0, 1]);
    await assert.rejects(tindak(operator, id, "tutup"), AksesDitolak, "penerima tidak bisa menutup");

    const lusa = tambahHari(hariIni, 2, "hari");
    assert.ok((await tindak(ketua, id, "kembalikan", "Lampirkan datanya.", { tenggat: lusa })).ok);
    const x = await lihat(kepala, id);
    assert.deepEqual([x.dibuka!.status, x.dibuka!.tenggat, x.dibuka!.perlu], ["terbuka", lusa, true]);
    assert.ok((await tindak(kepala, id, "lapor", "Data sudah terlampir.", { berkas: PDF })).ok);
    assert.ok((await tindak(ketua, id, "tutup", null)).ok);
    assert.deepEqual((await lihat(operator, id)).jejak.map((j) => j.aksi), ["buat", "lapor", "kembalikan", "lapor", "tutup"]);
    assert.equal((await tindak(ketua, id, "batalkan")).ok, false, "selesai adalah akhir");
  });

  test("beberapa penerima: status sendiri-sendiri, tiap penerima hanya melihat miliknya", async () => {
    await buat({ penerima: [`opd:${dkp}`, "koordinator:1", "koordinator:3", "sekretaris", "sekretariat"] });
    assert.equal((await lihat(ketua)).arahan.length, 5);
    for (const [u, nama] of [[operator, "Dinas Ketahanan Pangan"], [bappeda, "Koordinator Dimensi 1"], [pbj, "Koordinator Dimensi 3"], [sekretaris, "Sekretaris Tim"], [sekretariat, "Sekretariat"]] as const) {
      assert.deepEqual((await lihat(u)).arahan.map((a) => a.penerima), [nama]);
    }
    const milikPbj = (await lihat(pbj)).arahan[0]!.id;
    assert.equal((await tindak(bappeda, milikPbj, "lapor")).ok, false);
    assert.equal((await lihat(bappeda, milikPbj)).dibuka, null);
    assert.ok((await tindak(pbj, milikPbj, "lapor")).ok);
    assert.deepEqual((await lihat(ketua)).arahan.filter((a) => a.perlu).map((a) => a.penerima), ["Koordinator Dimensi 3"]);
    for (const u of [bupati, { ...operator, peranAktif: "admin" as const }]) await assert.rejects(lihat(u), AksesDitolak);
    await assert.rejects(buatArahan(sekretaris, isi(), null, klien), AksesDitolak);
  });

  test("tenggat: sebelum hari ini ditolak; yang lewat ditandai; penerima asing ditolak", async () => {
    const lalu = await buatArahan(ketua, isi({ tenggat: tambahHari(hariIni, 0, "hari") }), null, klien);
    assert.ok(lalu.ok, "hari ini boleh");
    const kemarin = new Date(`${hariIni}T00:00:00Z`); kemarin.setUTCDate(kemarin.getUTCDate() - 1);
    const r = await buatArahan(ketua, isi({ tenggat: kemarin.toISOString().slice(0, 10) }), null, klien);
    assert.ok(!r.ok && r.kolom === "tenggat");
    assert.equal((await lihat(operator, null, tambahHari(hariIni, 3, "hari"))).arahan[0]!.lewatTenggat, true);
    const asing = await buatArahan(ketua, isi({ penerima: ["opd:11111111-1111-4111-8111-111111111111"] }), null, klien);
    assert.ok(!asing.ok && asing.kolom === "penerima");
  });

  test("KM-07, KM-08: diturunkan dari keputusan Bupati; pengirim dan Bupati melihat statusnya", async () => {
    const k = await kirimRekomendasi(bappeda, { dimensiNo: 1, isu: "Belum ada walidata", usulan: "Tetapkan walidata dengan SK.", urgensi: "segera", masalahId: null }, null, klien);
    assert.ok(k.ok);
    assert.ok((await tindakRekomendasi(ketua, { id: k.id, versi: 1, aksi: "teruskan", catatan: null }, null, klien)).ok);
    assert.ok((await tindakRekomendasi(bupati, { id: k.id, versi: 2, aksi: "setuju-catatan", catatan: "Selesai sebelum Maret." }, null, klien)).ok);
    const f = await dataArahan(ketua, { buka: null, baru: false, rekomendasi: k.id }, hariIni);
    assert.ok(f.periode && f.formulir?.awal);
    assert.deepEqual(f.formulir.awal.penerima, ["koordinator:1"]);
    assert.match(f.formulir.awal.isi, /Tetapkan walidata[\s\S]*Catatan Bupati: Selesai sebelum Maret/);
    const opd = f.formulir.penerima.find((p) => p.kelompok === "Perangkat daerah")!.isi;
    assert.ok(opd.some((o) => o.berakun) && opd.some((o) => !o.berakun));

    await buat({ rekomendasiId: k.id });
    for (const u of [bappeda, bupati, ketua]) {
      const r = await dataRekomendasiBupati(u, { buka: k.id, masalah: null });
      assert.ok(r.periode);
      assert.deepEqual(r.arahan.map((a) => [a.penerima, a.status]), [["Dinas Ketahanan Pangan", "terbuka"]], u.username);
    }
  });

  test("lampiran hanya untuk Ketua dan penerimanya; database menjaga urutan dan jejak", async () => {
    const id = await buat({}, PDF);
    const berkas = (await lihat(ketua, id)).jejak[0]!.berkas!.id;
    assert.ok((await lampiranArahan(operator, berkas)) && (await lampiranArahan(ketua, berkas)));
    for (const u of [pbj, sekretariat, sekretaris, bupati]) assert.equal(await lampiranArahan(u, berkas), null, u.username);
    await assert.rejects(d.updateTable("arahan").set({ status: "selesai" }).where("id", "=", id).execute(), /harus dilaporkan/);
    await tindak(ketua, id, "batalkan");
    await assert.rejects(d.updateTable("arahan").set({ status: "terbuka" }).where("id", "=", id).execute(), /tidak bisa diubah/);
    await assert.rejects(d.deleteFrom("jejak_arahan").execute(), /hanya boleh ditambah/);
  });
});

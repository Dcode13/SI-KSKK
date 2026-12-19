// Tes murni hitung nilai KSKK (PN-04 s.d. PN-10, keputusan 0004, 0005, dan 0007).
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { hitungNilaiOpd, kategoriNilai, keadaanPeriode, peringkatCapaian, type LangkahNilai } from "../nilai";

const HARI = "2027-03-01";
const t = (nilai: number) => ({ status: "terverifikasi" as const, nilai, batas: "2027-02-15" });

describe("kategoriNilai (PN-10)", () => {
  test("ambang batas", () => {
    assert.deepEqual([85, 84.99, 70, 55, 40, 39.9].map(kategoriNilai), ["Sangat Baik", "Baik", "Baik", "Cukup", "Kurang", "Sangat Kurang"]);
    assert.equal(kategoriNilai(null), null);
  });
});

describe("keadaanPeriode (PN-05, PN-06)", () => {
  test("terverifikasi dinilai; belum dikirim lewat > 7 hari = 0; lainnya belum dihitung", () => {
    assert.deepEqual(keadaanPeriode(t(75), HARI), { keadaan: "dinilai", nilai: 75 });
    assert.deepEqual(keadaanPeriode({ status: null, nilai: null, batas: "2027-02-20" }, HARI), { keadaan: "tidak_dilaporkan", nilai: 0 }); // 9 hari
    assert.equal(keadaanPeriode({ status: "draf", nilai: null, batas: "2027-02-22" }, HARI).keadaan, "belum_dihitung"); // tepat 7 hari
    assert.equal(keadaanPeriode({ status: "diajukan", nilai: null, batas: "2027-01-01" }, HARI).keadaan, "belum_dihitung");
    assert.equal(keadaanPeriode({ status: "dikembalikan", nilai: null, batas: "2027-01-01" }, HARI).keadaan, "belum_dihitung");
    assert.equal(keadaanPeriode({ status: null, nilai: null, batas: null }, HARI).keadaan, "belum_dihitung");
  });
});

const l = (kunci: string, dimensiNo: number, periode: LangkahNilai["periode"], x: Partial<LangkahNilai> = {}): LangkahNilai => ({ kunci, dimensiNo, dinilai: true, bersyarat: false, periode, ...x });
const kosong = { status: null, nilai: null, batas: "2027-12-31" };

describe("hitungNilaiOpd (keputusan 0005 dan 0007)", () => {
  test("satu langkah 100 dari banyak langkah: capaian kecil, rata-rata 100, kategori belum ditetapkan", () => {
    // Keadaan DKP 19 Des 2026: 8 dimensi, D1 punya 7 langkah dan baru satu yang dinilai.
    const langkah = [l("a", 1, [t(100)]), ...Array.from({ length: 6 }, (_, i) => l(`b${i}`, 1, [kosong])), ...[2, 3, 4, 5, 6, 8, 9].map((n) => l(`d${n}`, n, [kosong]))];
    const h = hitungNilaiOpd(langkah, HARI);
    assert.equal(h.dimensi[0]!.capaian, 14.29);
    assert.equal(h.capaian, 1.79);
    assert.equal(h.rata, 100);
    assert.equal(h.kategori, null);
    assert.equal(h.dimensi[0]!.kategori, null);
  });

  test("semua langkah dinilai: capaian = rata-rata; rata-rata dimensi, bukan rata-rata langkah; kegiatan khusus tidak dihitung", () => {
    const h = hitungNilaiOpd([l("a", 1, [t(100)]), l("b", 8, [t(50)]), l("c", 8, [t(50)]), l("d", 8, [t(50)]), l("k", 1, [t(0)], { dinilai: false })], HARI);
    assert.deepEqual(h.dimensi.map((d) => [d.dimensiNo, d.capaian, d.rata, d.kategori]), [[1, 100, 100, "Sangat Baik"], [8, 50, 50, "Kurang"]]);
    assert.deepEqual([h.capaian, h.rata, h.kategori], [75, 75, "Baik"]);
  });

  test("kategori ditetapkan setelah semua dimensi punya nilai, dari rata-rata yang sudah dinilai", () => {
    const h = hitungNilaiOpd([l("a", 1, [t(100)]), l("b", 1, [kosong]), l("c", 2, [t(80)]), l("d", 2, [kosong])], HARI);
    assert.deepEqual([h.capaian, h.rata, h.kategori], [45, 90, "Sangat Baik"]);
    assert.equal(h.dimensi[0]!.kategori, null, "dimensi: menunggu semua langkahnya");
  });

  test("tidak dilaporkan menurunkan rata-rata juga, bukan hanya capaian", () => {
    const h = hitungNilaiOpd([l("a", 1, [t(100)]), l("b", 1, [{ status: null, nilai: null, batas: "2027-01-10" }])], HARI);
    assert.deepEqual([h.capaian, h.rata], [50, 50]);
  });

  test("langkah berkala: periode yang belum dinilai bernilai 0 di capaian, diabaikan di rata-rata", () => {
    const h = hitungNilaiOpd([l("tw", 8, [t(100), t(50), kosong, { status: "diajukan", nilai: null, batas: "2027-01-10" }])], HARI);
    assert.deepEqual([h.langkah[0]!.rata, h.langkah[0]!.capaian], [75, 37.5]);
    assert.deepEqual(h.ringkas, { terverifikasi: 2, tidakDilaporkan: 0, belumDihitung: 2 });
  });

  test("langkah bersyarat baru dihitung bila dikirim", () => {
    const syarat = (status: "draf" | "diajukan" | null) => l("s", 1, [{ status, nilai: null, batas: null }], { bersyarat: true });
    assert.equal(hitungNilaiOpd([l("a", 1, [t(100)]), syarat(null)], HARI).capaian, 100);
    assert.equal(hitungNilaiOpd([l("a", 1, [t(100)]), syarat("draf")], HARI).capaian, 100);
    assert.equal(hitungNilaiOpd([l("a", 1, [t(100)]), syarat("diajukan")], HARI).capaian, 50);
  });

  test("tanpa nilai: capaian 0, rata-rata dan kategori kosong", () => {
    const h = hitungNilaiOpd([l("x", 1, [kosong])], HARI);
    assert.deepEqual([h.capaian, h.rata, h.kategori], [0, null, null]);
    assert.equal(hitungNilaiOpd([], HARI).capaian, 0);
  });

  test("peringkat: nilai sama berperingkat sama; capaian 0 belum berperingkat", () => {
    const x = [10, 8, 8, 5, 0];
    assert.deepEqual(x.map((n) => peringkatCapaian(n, x)), [1, 2, 2, 4, null]);
  });
});

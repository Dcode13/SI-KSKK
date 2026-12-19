import assert from "node:assert/strict";
import { test } from "node:test";
import { daftarKejadian, statusBatas, uraiBatas } from "../aturan-batas";
import { batasRelatifUntukTahun, kunciPeristiwa } from "../peristiwa";

const PELANTIKAN = { kdh_dilantik: ["2024-12-06"] };
const relatif = (s: string) => uraiBatas(s) as Extract<ReturnType<typeof uraiBatas>, { jenis: "relatif_peristiwa" }>;

test("sinonim peristiwa KDH dikenali; peristiwa OPD tidak", () => {
  for (const t of ["pelantikan KDH", "KDH dilantik", "KDH & Wakil dilantik"]) assert.equal(kunciPeristiwa(t)?.kunci, "kdh_dilantik", t);
  assert.equal(kunciPeristiwa("Musrenbang")?.kunci, "musrenbang_rpjmd");
  assert.equal(kunciPeristiwa("LHP diterima"), null);
});

test("pelantikan 6 Des 2024: batas RPJMD/Renstra dihitung dan jatuh di 2024–2025", () => {
  const cek = (teks: string) => batasRelatifUntukTahun(relatif(teks), 2025, PELANTIKAN);
  assert.deepEqual(batasRelatifUntukTahun(relatif("Paling lambat 1 minggu setelah pelantikan KDH"), 2024, PELANTIKAN), {
    keadaan: "berlaku", definisi: kunciPeristiwa("KDH dilantik"), batas: "2024-12-13", tanggalPeristiwa: "2024-12-06",
  });
  assert.equal((cek("Paling lambat 45 hari setelah KDH dilantik") as { batas: string }).batas, "2025-01-20");
  assert.equal((cek("Paling lambat 15 hari setelah KDH dilantik") as { keadaan: string }).keadaan, "tidak_berlaku"); // 21 Des 2024
  assert.equal((cek("Paling lambat 170 hari setelah KDH dilantik") as { batas: string }).batas, "2025-05-25");
  assert.equal((cek("Paling lambat 6 bulan setelah KDH & Wakil dilantik") as { batas: string }).batas, "2025-06-06");
});

test("tahun kerja 2027: langkah KDH tidak berlaku (tanpa kejadian); tanpa tanggal tetap menunggu", () => {
  const a = uraiBatas("Paling lambat 15 hari setelah KDH dilantik");
  assert.deepEqual(daftarKejadian(a, 2027, PELANTIKAN), []);
  assert.deepEqual(statusBatas(a, 2027, "2026-12-18", PELANTIKAN), { nada: "tanpa_tanggal", label: "Tidak berlaku tahun ini (batas 21 Des 2024)", tanggal: [] });
  assert.deepEqual(daftarKejadian(a, 2027), [{ ke: 1, label: null, batas: null }]);
  assert.equal(statusBatas(a, 2027, "2026-12-18").label, "Menunggu tanggal: Pelantikan Bupati dan Wakil Bupati (KDH)");
  // Pelantikan berikutnya (mis. 2029) membuat langkah berlaku lagi di tahun itu.
  const dua = { kdh_dilantik: ["2024-12-06", "2029-12-10"] };
  assert.deepEqual(daftarKejadian(a, 2029, dua), [{ ke: 1, label: null, batas: "2029-12-25" }]);
  assert.equal(statusBatas(a, 2029, "2029-12-20", dua).label, "5 hari lagi");
});

test("peristiwa tingkat OPD (LHP) tetap menunggu", () => {
  const a = uraiBatas("Paling lambat 10 hari kerja setelah LHP diterima");
  assert.equal(statusBatas(a, 2027, "2027-01-01", PELANTIKAN).label, "Menunggu tanggal: LHP diterima");
  assert.equal(daftarKejadian(a, 2027, PELANTIKAN).length, 1);
});

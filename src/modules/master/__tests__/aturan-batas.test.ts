// Teks batas diambil dari Instrumen Monev KSKK apa adanya.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { daftarKejadian, statusBatas, tambahHari, tanggalTenggat, uraiBatas, uraianAturan } from "../aturan-batas";

describe("uraiBatas", () => {
  test("tanggal terhadap tahun anggaran: N-1, tahun berjalan, setelah TA berakhir", () => {
    assert.deepEqual(uraiBatas("Paling lambat 15 Februari N-1"), { jenis: "tanggal_ta", tenggat: [{ hari: 15, bulan: 2, ta: 1 }] });
    assert.deepEqual(uraiBatas("Paling lambat 15 Mei tahun berjalan"), { jenis: "tanggal_ta", tenggat: [{ hari: 15, bulan: 5, ta: 0 }] });
    assert.deepEqual(uraiBatas("Paling lambat 10 Januari setelah TA berakhir"), { jenis: "tanggal_ta", tenggat: [{ hari: 10, bulan: 1, ta: -1 }] });
    assert.deepEqual(uraiBatas("Paling lambat 15 September"), { jenis: "tanggal_ta", tenggat: [{ hari: 15, bulan: 9, ta: 0 }] });
  });

  test("singkatan bulan, beberapa tanggal, minggu ke-n, akhir triwulan", () => {
    assert.deepEqual(uraiBatas("Saat OPD menginput RUP (maks. 30 Des N-1)"), { jenis: "tanggal_ta", tenggat: [{ hari: 30, bulan: 12, ta: 1 }] });
    assert.deepEqual(uraiBatas("Batas input 20 April, dikunci 30 April N-1").jenis, "tanggal_ta");
    const dua = uraiBatas("IKK/IKU: maks. 15 Jan; Laporan: maks. 30 Jan setelah TA");
    assert.deepEqual(dua, { jenis: "tanggal_ta", tenggat: [{ hari: 15, bulan: 1, ta: -1 }, { hari: 30, bulan: 1, ta: -1 }] });
    assert.deepEqual(uraiBatas("Paling lambat minggu ke-2 Januari"), { jenis: "tanggal_ta", tenggat: [{ hari: 14, bulan: 1, ta: 0 }] });
    assert.deepEqual(uraiBatas("Akhir triwulan II tahun berjalan"), { jenis: "tanggal_ta", tenggat: [{ hari: 30, bulan: 6, ta: 0 }] });
    assert.equal((uraiBatas("Pemisahan fungsi: 31 Maret; inventarisasi/opname aset minimal semesteran (30 Juni dan 31 Desember)") as { tenggat: unknown[] }).tenggat.length, 3);
  });

  test("relatif terhadap peristiwa, dengan dan tanpa jumlah", () => {
    assert.deepEqual(uraiBatas("Paling lambat 45 hari setelah KDH dilantik"), { jenis: "relatif_peristiwa", jumlah: 45, satuan: "hari", arah: "setelah", peristiwa: "KDH dilantik" });
    assert.deepEqual(uraiBatas("Paling lambat 10 hari kerja setelah LHP diterima"), { jenis: "relatif_peristiwa", jumlah: 10, satuan: "hari_kerja", arah: "setelah", peristiwa: "LHP diterima" });
    assert.deepEqual(uraiBatas("Paling lambat 1 minggu setelah pelantikan KDH"), { jenis: "relatif_peristiwa", jumlah: 1, satuan: "minggu", arah: "setelah", peristiwa: "pelantikan KDH" });
    assert.deepEqual(uraiBatas("Paling lambat 6 bulan setelah KDH & Wakil dilantik"), { jenis: "relatif_peristiwa", jumlah: 6, satuan: "bulan", arah: "setelah", peristiwa: "KDH & Wakil dilantik" });
    assert.deepEqual(uraiBatas("Rencana tindak lanjut ≤ 14 hari kerja dan penyelesaian ≤ 60 hari sejak hasil diterima"), { jenis: "relatif_peristiwa", jumlah: 14, satuan: "hari_kerja", arah: "setelah", peristiwa: "hasil diterima" });
    assert.deepEqual(uraiBatas("Setelah penetapan pemenang"), { jenis: "relatif_peristiwa", jumlah: 0, satuan: "hari", arah: "setelah", peristiwa: "penetapan pemenang" });
    assert.deepEqual(uraiBatas("Sebelum pengumuman tender"), { jenis: "relatif_peristiwa", jumlah: 0, satuan: "hari", arah: "sebelum", peristiwa: "pengumuman tender" });
    assert.deepEqual(uraiBatas("Setelah evaluasi periodik").jenis, "relatif_peristiwa");
    assert.deepEqual(uraiBatas("Setelah reviu Inspektorat (Maret)"), { jenis: "relatif_peristiwa", jumlah: 0, satuan: "hari", arah: "setelah", peristiwa: "reviu Inspektorat" });
  });

  test("berkala dengan tenggat setelah periode berakhir", () => {
    assert.deepEqual(uraiBatas("Setiap triwulan, paling lambat tanggal 10 setelah triwulan berakhir"), { jenis: "berkala", pola: "triwulanan", setelahAkhir: { jumlah: 10, satuan: "hari" } });
    assert.deepEqual(uraiBatas("Rekonsiliasi dan reviu paling lambat 10 hari kerja setelah akhir bulan"), { jenis: "berkala", pola: "bulanan", setelahAkhir: { jumlah: 10, satuan: "hari_kerja" } });
    assert.deepEqual(uraiBatas("Pemantauan bulanan; laporan paling lambat tanggal 5 bulan berikutnya"), { jenis: "berkala", pola: "bulanan", setelahAkhir: { jumlah: 5, satuan: "hari" } });
    assert.deepEqual(uraiBatas("Setiap caturwulan (4 bulan sekali)"), { jenis: "berkala", pola: "caturwulan" });
    assert.deepEqual(uraiBatas("Setiap minggu dan setiap akhir bulan"), { jenis: "berkala", pola: "mingguan" });
    assert.deepEqual(uraiBatas("Per tahun"), { jenis: "berkala", pola: "tahunan" });
    assert.deepEqual(uraiBatas("Periodik sesuai jadwal Tim Pengendali KSKK"), { jenis: "berkala", pola: "periodik" });
  });

  test("berkelanjutan, bersyarat, dan yang perlu ditetapkan Sekretariat", () => {
    for (const s of ["Berkelanjutan", "Berkelanjutan (setiap transaksi)", "Berkala sesuai kebutuhan", "Selama pelaksanaan pekerjaan (mingguan/bulanan)", "Setiap selesai layanan", "Sesuai kondisi dan kebutuhan"]) {
      assert.equal(uraiBatas(s).jenis, "berkelanjutan", s);
    }
    assert.deepEqual(uraiBatas("Jika ada pengaduan/risiko tinggi terdeteksi"), { jenis: "bersyarat", syarat: "ada pengaduan/risiko tinggi terdeteksi" });
    for (const s of ["Sesuai jadwal pembahasan APBD", "Awal tahun anggaran", "Dalam proses penyusunan RKA/DPA", "", null]) {
      assert.equal(uraiBatas(s).jenis, "belum_dipetakan", String(s));
    }
  });
});

describe("tanggalTenggat dan uraianAturan", () => {
  test("tanggal selalu jatuh di tahun kerja; tanggal yang tidak ada → null", () => {
    assert.equal(tanggalTenggat({ hari: 15, bulan: 2, ta: 1 }, 2027), "2027-02-15");
    assert.equal(tanggalTenggat({ hari: 10, bulan: 1, ta: -1 }, 2027), "2027-01-10");
    assert.equal(tanggalTenggat({ hari: 29, bulan: 2, ta: 0 }, 2027), null);
    assert.equal(tanggalTenggat({ hari: 29, bulan: 2, ta: 0 }, 2028), "2028-02-29");
  });

  test("uraian singkat", () => {
    assert.equal(uraianAturan(uraiBatas("Paling lambat 15 Februari N-1")), "15 Feb (untuk TA berikutnya)");
    assert.equal(uraianAturan(uraiBatas("Paling lambat 10 hari kerja setelah LHP diterima")), "10 hari kerja setelah LHP diterima");
    assert.equal(uraianAturan(uraiBatas("Setelah penetapan pemenang")), "Setelah penetapan pemenang");
  });
});


describe("statusBatas", () => {
  test("tanggal: aman, mendekati (≤ 14 hari), hari ini, lewat; beberapa tanggal memakai yang terakhir", () => {
    const a = uraiBatas("Paling lambat 15 Februari N-1");
    assert.deepEqual(statusBatas(a, 2027, "2026-12-18"), { nada: "aman", label: "59 hari lagi", tanggal: ["2027-02-15"] });
    assert.equal(statusBatas(a, 2027, "2027-02-01").nada, "dekat");
    assert.equal(statusBatas(a, 2027, "2027-02-15").label, "Batas hari ini");
    assert.deepEqual(statusBatas(a, 2027, "2027-02-18"), { nada: "lewat", label: "Lewat 3 hari", tanggal: ["2027-02-15"] });
    const dua = statusBatas(uraiBatas("Batas input 20 April, dikunci 30 April N-1"), 2027, "2027-04-25");
    assert.deepEqual([dua.nada, dua.tanggal], ["dekat", ["2027-04-20", "2027-04-30"]]);
  });

  test("jenis tanpa tanggal tetap punya label yang jelas", () => {
    assert.equal(statusBatas(uraiBatas("Paling lambat 10 hari kerja setelah LHP diterima"), 2027, "2027-01-01").label, "Menunggu tanggal: LHP diterima");
    assert.equal(statusBatas(uraiBatas("Berkelanjutan"), 2027, "2027-01-01").nada, "tanpa_tanggal");
    assert.equal(statusBatas(uraiBatas("Awal tahun anggaran"), 2027, "2027-01-01").label, "Batas belum ditetapkan Sekretariat");
  });
});

describe("daftarKejadian", () => {
  test("triwulanan + tanggal 10 setelah triwulan berakhir → 4 kejadian; TW IV jatuh di tahun berikutnya", () => {
    const k = daftarKejadian(uraiBatas("Setiap triwulan, paling lambat tanggal 10 setelah triwulan berakhir"), 2027);
    assert.deepEqual(k, [
      { ke: 1, label: "Triwulan I", batas: "2027-04-10" },
      { ke: 2, label: "Triwulan II", batas: "2027-07-10" },
      { ke: 3, label: "Triwulan III", batas: "2027-10-10" },
      { ke: 4, label: "Triwulan IV", batas: "2028-01-10" },
    ]);
  });

  test("bulanan dengan hari kerja melewati akhir pekan; semesteran tanpa tenggat = akhir periode", () => {
    const b = daftarKejadian(uraiBatas("Rekonsiliasi dan reviu paling lambat 10 hari kerja setelah akhir bulan"), 2027);
    assert.equal(b.length, 12);
    assert.deepEqual(b[0], { ke: 1, label: "Januari", batas: "2027-02-12" }); // akhir Januari (Minggu) + 10 hari kerja
    const s = daftarKejadian(uraiBatas("Setiap semester"), 2027);
    assert.deepEqual(s.map((x) => [x.label, x.batas]), [["Semester I", "2027-06-30"], ["Semester II", "2027-12-31"]]);
  });

  test("tanggal: satu kejadian dengan batas terakhir; relatif/berkelanjutan/periodik: satu kejadian tanpa batas", () => {
    assert.deepEqual(daftarKejadian(uraiBatas("Batas input 20 April, dikunci 30 April N-1"), 2027), [{ ke: 1, label: null, batas: "2027-04-30" }]);
    assert.deepEqual(daftarKejadian(uraiBatas("Paling lambat 10 hari kerja setelah LHP diterima"), 2027), [{ ke: 1, label: null, batas: null }]);
    assert.deepEqual(daftarKejadian(uraiBatas("Periodik sesuai jadwal Tim Pengendali KSKK"), 2027), [{ ke: 1, label: null, batas: null }]);
  });

  test("tambahHari: hari kerja melompati Sabtu dan Minggu", () => {
    assert.equal(tambahHari("2027-01-29", 1, "hari_kerja"), "2027-02-01"); // Jumat → Senin
    assert.equal(tambahHari("2027-01-31", 10, "hari_kerja"), "2027-02-12");
    assert.equal(tambahHari("2027-12-31", 10, "hari"), "2028-01-10");
  });
});

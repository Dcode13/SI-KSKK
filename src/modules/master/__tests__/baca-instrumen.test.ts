// Berkas Excel dibuat di dalam tes dengan susunan yang sama seperti Instrumen Monev KSKK.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import ExcelJS from "exceljs";
import { bacaInstrumen } from "../baca-instrumen";

const JUDUL = ["No.", "Langkah KSKK", "Variabel / Sub-Indikator", "Sumber Bukti / Dokumen", "Batas Waktu (Kecepatan)", "Target Ketepatan (Substansi)", "Realisasi Waktu Pelaksanaan", "Realisasi Dokumen / Bukti", "Keterangan / Tindak Lanjut"];

async function buatBerkas(isi: (wb: ExcelJS.Workbook) => void): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  isi(wb);
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

function sheetDimensi(wb: ExcelJS.Workbook, nama: string, baris: (string | null)[][]) {
  const ws = wb.addWorksheet(nama);
  ws.addRow([`INSTRUMEN MONEV KSKK — ${nama}`]);
  ws.addRow(["OPD:"]);
  ws.addRow([]);
  ws.addRow(JUDUL);
  for (const b of baris) {
    const r = ws.addRow(b);
    // Baris subbab digabung A:I seperti berkas aslinya.
    if (b.length === 1) ws.mergeCells(r.number, 1, r.number, 9);
  }
}

describe("bacaInstrumen", () => {
  test("membaca subbab gabungan, subbab huruf + judul, langkah, dan mengabaikan sheet lain", async () => {
    const berkas = await buatBerkas((wb) => {
      wb.addWorksheet("Sampul").addRow(["INSTRUMEN MONITORING DAN EVALUASI"]);
      sheetDimensi(wb, "Dim.1 Perencanaan&Data", [
        ["  D. Renja PD & Perubahan"],
        ["25", "Pembentukan Tim Penyusun Renja PD", "Kepala OPD membentuk tim", "SK Tim Penyusun Renja", "Paling lambat 15 Februari N-1", "SK diterbitkan oleh Kepala OPD"],
        ["26", "Penyusunan Rancangan Awal Renja PD", "Memuat program", "Dokumen Rancangan Awal Renja PD", "Paling lambat 1 Maret N-1", "Dokumen selaras dengan Renstra PD"],
      ]);
      sheetDimensi(wb, "Dim.8 APIP&Pencegahan", [
        ["B", "Ketaatan dalam Pelaksanaan SPIP"],
        ["1", "Menetapkan Satgas SPIP", "Satgas terbentuk", "SK Satgas", "Paling lambat 31 Januari", "SK memuat seluruh unit"],
        ["  B. Tindak Lanjut Temuan LHP BPK/APIP"],
        ["1", "Penyusunan Rencana Aksi TL LHP", "Rencana aksi", "Dokumen Rencana Aksi", "Paling lambat 10 hari kerja setelah LHP diterima", "Disetujui Kepala OPD"],
        ["", "Langkah tanpa nomor", null, null, null, null],
      ]);
    });

    const h = await bacaInstrumen(berkas);
    assert.deepEqual(h.sheetDiabaikan, ["Sampul"]);
    assert.deepEqual(h.subbab.map((s) => [s.dimensiNo, s.kode, s.judul]), [
      [1, "D", "Renja PD & Perubahan"],
      [8, "B", "Ketaatan dalam Pelaksanaan SPIP"],
      [8, "B", "Tindak Lanjut Temuan LHP BPK/APIP"],
    ]);
    assert.equal(h.langkah.length, 5);
    const l = h.langkah[0]!;
    assert.equal(l.noAsli, "25");
    assert.equal(l.sumberBukti, "SK Tim Penyusun Renja");
    assert.deepEqual(l.aturan, { jenis: "tanggal_ta", tenggat: [{ hari: 15, bulan: 2, ta: 1 }] });
    assert.deepEqual(h.langkah.map((x) => [x.dimensiNo, x.subbabUrutan, x.urutan]), [[1, 1, 1], [1, 1, 2], [8, 1, 1], [8, 2, 2], [8, 2, 3]]);
    assert.equal(h.langkah[3]!.aturan.jenis, "relatif_peristiwa");

    const pesan = h.peringatan.map((p) => p.pesan);
    assert.ok(h.peringatan.every((p) => p.tingkat === "peringatan"));
    assert.ok(pesan.some((p) => p.includes("Kode subbab B")));
    assert.ok(pesan.some((p) => p.includes("Nomor ganda di Dimensi 8: 1")));
    assert.ok(pesan.some((p) => p.includes('"Langkah tanpa nomor" tidak bernomor')));
    assert.ok(pesan.some((p) => p.includes("Sheet Dimensi 2 tidak ada")));
  });

  test("berkas tanpa sheet dimensi atau bukan Excel → galat", async () => {
    const tanpaDim = await bacaInstrumen(await buatBerkas((wb) => wb.addWorksheet("Lembar1").addRow(["x"])));
    assert.ok(tanpaDim.peringatan.some((p) => p.tingkat === "galat"));
    const rusak = await bacaInstrumen(new TextEncoder().encode("bukan excel"));
    assert.equal(rusak.peringatan[0]?.tingkat, "galat");
  });
});

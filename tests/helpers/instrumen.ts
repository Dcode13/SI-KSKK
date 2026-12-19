// Membuat berkas Excel kecil berformat Instrumen Monev KSKK untuk tes.
import ExcelJS from "exceljs";

const JUDUL = ["No.", "Langkah KSKK", "Variabel / Sub-Indikator", "Sumber Bukti / Dokumen", "Batas Waktu (Kecepatan)", "Target Ketepatan (Substansi)", "Realisasi Waktu Pelaksanaan", "Realisasi Dokumen / Bukti", "Keterangan / Tindak Lanjut"];

/** `penanda` membuat isi berkas berbeda (sha256 berbeda) tanpa mengubah susunan. */
export async function berkasInstrumenUji(penanda = "1"): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  // Waktu tetap: exceljs menulis waktu pembuatan ke berkas, jadi tanpa ini dua berkas
  // "sama" yang dibuat di detik berbeda punya sha256 berbeda.
  wb.created = wb.modified = new Date("2026-01-01T00:00:00Z");
  wb.addWorksheet("Sampul").addRow([`INSTRUMEN MONITORING DAN EVALUASI ${penanda}`]);
  const ws = wb.addWorksheet("Dim.1 Perencanaan&Data");
  ws.addRow(["INSTRUMEN MONEV KSKK — DIM.1"]);
  ws.addRow([]);
  ws.addRow([]);
  ws.addRow(JUDUL);
  const sb = ws.addRow(["  D. Renja PD & Perubahan"]);
  ws.mergeCells(sb.number, 1, sb.number, 9);
  ws.addRow(["25", "Pembentukan Tim Penyusun Renja PD", "Kepala OPD membentuk tim", "SK Tim Penyusun Renja", "Paling lambat 15 Februari N-1", "SK diterbitkan oleh Kepala OPD"]);
  ws.addRow(["26", "Penyusunan Rancangan Awal Renja PD", "Memuat program", "Dokumen Rancangan Awal Renja PD", "Sesuai jadwal yang ditetapkan", "Dokumen selaras dengan Renstra PD"]);
  const ws9 = wb.addWorksheet("Dim.9 Pelaporan");
  ws9.addRow(["INSTRUMEN MONEV KSKK — DIM.9"]);
  ws9.addRow(JUDUL);
  ws9.addRow(["  C. LKPD"]);
  ws9.addRow(["8", "Penutupan Buku Kas & Akuntansi OPD", "Seluruh OPD menutup buku kas", "Bukti Penutupan Buku Kas", "Paling lambat 10 Januari setelah TA berakhir", "Buku kas ditutup tepat waktu"]);
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

// Membuat templat rencana aksi Dinas Ketahanan Pangan yang sudah terisi Form KSKK DKP (148 baris).
// Hanya MEMBACA database (katalog periode berjalan, rincian dan kegiatan yang sudah ada); tidak menulis apa pun.
// Hasilnya diunggah operator DKP di menu Rencana aksi → "Isi rencana kerja lewat Excel", sehingga semua
// pemeriksaan impor aplikasi tetap berlaku.
//
// Jalankan: npm run form:dkp -- [berkas-keluaran.xlsx]
import { writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { FORM_DKP } from "../database/seeds/dev/form-dkp";
import { db } from "../src/core/db";
import { formatTanggal, hariIniWita } from "../src/core/lib/tanggal";
import { dataTemplat } from "../src/modules/rencana-opd/data";
import { barisForm, isiTemplatDariForm, type FormOpd, type PemetaanBaris } from "../src/modules/rencana-opd/form-opd";
import { buatTemplat, namaBerkasTemplat } from "../src/modules/rencana-opd/templat";

const WARNA = { judul: "FF1E3A5F", kelompok: "FFDCEFEA", sesuai: "FFFFE4E1", khusus: "FFFFF1DF", garis: "FFC9D3DE", redup: "FF6B7B8F" };
const isi = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const g = { style: "thin" as const, color: { argb: WARNA.garis } };
const garis: Partial<ExcelJS.Borders> = { top: g, left: g, bottom: g, right: g };
const tgl = (iso: string | null) => (iso ? formatTanggal(iso) : "–");

/** Tambah lembar pemetaan dan catatan di Petunjuk. Lembar ini diabaikan saat templat diunggah. */
export async function tambahLembarPemetaan(xlsx: Uint8Array, form: FormOpd, pemetaan: PemetaanBaris[], namaDimensi: Map<number, string>): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(xlsx) as unknown as ExcelJS.Buffer);
  const rincian = pemetaan.filter((p) => p.jenis === "rincian");
  const disesuaikan = rincian.filter((p) => p.disesuaikan);

  const p = wb.getWorksheet("Petunjuk")!;
  p.addRow([]);
  p.addRow(["", `Sudah terisi dari ${form.judul} (${pemetaan.length} baris): ${rincian.length} rincian tahapan dan ${pemetaan.length - rincian.length} kegiatan khusus.`]).font = { bold: true, color: { argb: WARNA.judul } };
  p.addRow(["", `Ke mana setiap baris Form masuk, dan ${disesuaikan.length} rencana tanggal yang disesuaikan ke batas Instrumen: lihat lembar "Pemetaan Form DKP".`]);

  const ws = wb.addWorksheet("Pemetaan Form DKP", { views: [{ state: "frozen", ySplit: 3 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } });
  const judul = ["Kode Form", "Tahapan kegiatan (Form)", "Batas di Form", "Masuk ke", "Dimensi aplikasi", "Langkah Instrumen induk", "Batas Instrumen", "Tanggal di templat", "Keterangan"];
  [9, 44, 13, 16, 26, 46, 14, 14, 60].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.addRow([`PEMETAAN ${form.judul.toUpperCase()} KE SI KSKK · TAHUN KERJA ${form.tahun}`]).font = { bold: true, size: 14, color: { argb: WARNA.judul } };
  ws.addRow([`Rincian tahapan tidak dinilai terpisah; nilai dihitung dari langkah Instrumen induknya. Kegiatan khusus dipantau setelah disahkan Sekretariat, tidak masuk nilai KSKK. Baris merah: rencana tanggal disesuaikan ke batas Instrumen.`]).font = { italic: true, color: { argb: WARNA.redup } };
  const h = ws.addRow(judul);
  h.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = isi(WARNA.judul); c.alignment = { vertical: "middle", wrapText: true }; c.border = garis; });
  h.height = 30;

  const perKode = new Map(pemetaan.map((x) => [x.kode, x]));
  let kelompokTerakhir = "";
  for (const { dimensi, kelompok, baris } of barisForm(form)) {
    const kunciKelompok = `${dimensi.no}|${kelompok.kode}`;
    if (kunciKelompok !== kelompokTerakhir) {
      kelompokTerakhir = kunciKelompok;
      const r = ws.addRow([kelompok.kode, `${kelompok.judul.toUpperCase()}  ·  Dimensi ${dimensi.no} Form: ${dimensi.nama}`, "", "", "", "", "", "", kelompok.catatan ?? ""]);
      r.eachCell({ includeEmpty: true }, (c) => { c.fill = isi(WARNA.kelompok); c.border = garis; c.alignment = { vertical: "top", wrapText: true }; });
      r.font = { bold: true };
    }
    const x = perKode.get(baris.kode);
    if (!x) continue;
    const ket = [x.disesuaikan ? `Form ${tgl(x.batasForm)} melewati batas Instrumen ${tgl(x.batasInstrumen)}: disesuaikan.` : "", x.dilewati ? "Kegiatan sudah diajukan/disahkan di aplikasi; tidak diubah." : "", x.catatan ?? ""].filter(Boolean).join(" ");
    const r = ws.addRow([
      x.kode, x.tahapan, tgl(x.batasForm), x.jenis === "rincian" ? "Rincian tahapan" : "Kegiatan khusus",
      `D${x.dimensiAplikasi} ${namaDimensi.get(x.dimensiAplikasi) ?? ""}`,
      x.langkah ? `No. ${x.langkah.kode ?? "–"} · ${x.langkah.nama}` : "–", tgl(x.batasInstrumen), tgl(x.tanggal), ket,
    ]);
    r.eachCell({ includeEmpty: true }, (c) => {
      c.border = garis;
      c.alignment = { vertical: "top", wrapText: true };
      if (x.disesuaikan) c.fill = isi(WARNA.sesuai);
      else if (x.jenis === "khusus") c.fill = isi(WARNA.khusus);
    });
  }
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

async function main() {
  const form = FORM_DKP;
  const opd = await db().selectFrom("opd").select(["id", "nama"]).where("kode", "=", form.opdKode).executeTakeFirst();
  if (!opd) throw new Error(`OPD berkode "${form.opdKode}" tidak ada di database.`);
  const hariIni = hariIniWita();
  const dasar = await dataTemplat(opd.id, opd.nama, hariIni);
  if (!dasar) throw new Error("Tidak ada periode yang berjalan. Mulai periode di menu Master & periode.");

  const hasil = isiTemplatDariForm(dasar, form);
  if (hasil.galat.length) {
    console.error(`Templat tidak dibuat: ${hasil.galat.length} masalah.\n- ${hasil.galat.join("\n- ")}`);
    process.exitCode = 1;
    return;
  }
  const namaDimensi = new Map(dasar.dimensi.map((d) => [d.no, d.nama]));
  const xlsx = await tambahLembarPemetaan(await buatTemplat(hasil.templat), form, hasil.pemetaan, namaDimensi);
  const keluaran = process.argv[2] ?? namaBerkasTemplat(opd.nama, dasar.tahun).replace(/\.xlsx$/, " (dari Form DKP).xlsx");
  writeFileSync(keluaran, xlsx);

  const rincian = hasil.pemetaan.filter((p) => p.jenis === "rincian");
  const khusus = hasil.pemetaan.filter((p) => p.jenis === "khusus");
  console.log(`${keluaran}`);
  console.log(`${opd.nama}, tahun kerja ${dasar.tahun}: ${rincian.length} rincian pada ${new Set(rincian.map((p) => p.langkah!.id)).size} langkah Instrumen, ${khusus.length} kegiatan khusus${khusus.some((k) => k.dilewati) ? ` (${khusus.filter((k) => k.dilewati).length} dilewati)` : ""}.`);
  const sesuai = rincian.filter((p) => p.disesuaikan);
  if (sesuai.length) {
    console.log(`Rencana tanggal disesuaikan ke batas Instrumen (${sesuai.length}):`);
    for (const p of sesuai) console.log(`  ${p.kode.padEnd(6)} ${formatTanggal(p.batasForm)} → ${formatTanggal(p.tanggal)}  (D${p.dimensiAplikasi} no. ${p.langkah!.kode})`);
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/templat-form-dkp.ts")) {
  main()
    .catch((e: unknown) => {
      console.error(e instanceof Error ? e.message : e);
      process.exitCode = 1;
    })
    .finally(() => db().destroy());
}

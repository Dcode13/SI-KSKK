// Templat Excel rencana aksi OPD (keputusan 0003): dibuat aplikasi, diisi OPD, diunggah kembali.
// Setiap baris dikenali dari ID sistem dan posisinya, tanpa menebak padanan.
//
// Lembar "D<n> <nama dimensi>":
//   baris 1  "DIMENSI <n>. <NAMA>"  (dipakai mengenali dimensi)
//   baris 2  nama OPD dan tahun kerja; kolom ID (tersembunyi) berisi penanda pemilik "OPD:<id>:<tahun>"
//   baris 3  judul kolom (Jenis | Kode | Langkah / tahapan | Variabel | Sumber bukti | Batas / rencana tanggal | Target ketepatan | Status | ID sistem)
//   baris INSTRUMEN (terisi aplikasi, tidak dibaca kecuali ID-nya), diikuti baris rincian tahapan (kolom Jenis boleh kosong)
//   baris penanda "KEGIATAN KHUSUS OPD", diikuti baris kegiatan khusus
import type ExcelJS from "exceljs";
import { bukuKerjaBaru } from "@/core/lib/excel";

export interface IsiTemplat {
  opdId: string;
  opdNama: string;
  tahun: number;
  dibuat: string;
  dimensi: {
    no: number;
    nama: string;
    langkah: {
      id: string;
      kode: string | null;
      langkah: string;
      variabel: string | null;
      sumberBukti: string | null;
      batas: string | null;
      batasTeks: string | null;
      target: string | null;
      rincian: { kode: string | null; uraian: string; variabel: string | null; sumberBukti: string | null; tanggal: string | null; target: string | null }[];
    }[];
    kegiatan: { id: string; kode: string | null; langkah: string; variabel: string | null; sumberBukti: string | null; batas: string; target: string; status: string }[];
  }[];
}

export const KOLOM = { jenis: 1, kode: 2, langkah: 3, variabel: 4, bukti: 5, batas: 6, target: 7, status: 8, id: 9 } as const;
const JUDUL = ["Jenis", "Kode", "Langkah / tahapan kegiatan", "Variabel / sub indikator", "Sumber bukti (pisahkan dengan ;)", "Batas waktu / rencana tanggal", "Target ketepatan", "Status", "ID sistem"];
const LEBAR = [14, 8, 46, 30, 30, 15, 32, 16, 38];
export const PENANDA_KHUSUS = "KEGIATAN KHUSUS OPD";
const LABEL_STATUS: Record<string, string> = { draf: "Draf", diajukan: "Menunggu pengesahan", disahkan: "Disahkan (terkunci)", dikembalikan: "Dikembalikan" };
/** Nama berkas unduhan diawali nama OPD, supaya mudah dikenali saat beberapa templat tersimpan bersama. */
export const namaBerkasTemplat = (opdNama: string, tahun: number) => `${opdNama.replace(/[\\/:*?"<>|]/g, " ").trim()} - Templat Rencana Aksi KSKK ${tahun}.xlsx`;

/** Jumlah baris rincian kosong minimal di bawah setiap langkah Instrumen, dan baris kegiatan khusus kosong per lembar. */
const RINCIAN_KOSONG = 3;
const KHUSUS_KOSONG = 10;

const WARNA = {
  judul: "FF1E3A5F", instrumen: "FFE8EEF5", isian: "FFFFF9DB", khusus: "FFFFF1DF", penanda: "FFF7D9AE", garis: "FFC9D3DE", redup: "FF6B7B8F", jingga: "FF9A5B00",
};
const isi = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const garis: Partial<ExcelJS.Borders> = (() => {
  const g = { style: "thin" as const, color: { argb: WARNA.garis } };
  return { top: g, left: g, bottom: g, right: g };
})();

const tgl = (s: string) => new Date(`${s}T00:00:00Z`);
const namaLembar = (no: number, nama: string) => `D${no} ${nama}`.replace(/[[\]:*?/\\]/g, " ").slice(0, 31);

/** Perkiraan tinggi baris agar teks yang membungkus terlihat utuh (Excel tidak menyesuaikan otomatis saat dibuka). */
function tinggiBaris(nilai: unknown[]): number {
  let baris = 1;
  nilai.forEach((v, i) => {
    if (typeof v !== "string" || !v) return;
    const per = Math.max(1, Math.floor((LEBAR[i] ?? 12) * 0.85));
    baris = Math.max(baris, v.split("\n").reduce((n, t) => n + Math.max(1, Math.ceil(t.length / per)), 0));
  });
  return Math.min(15.5 * baris + 4, 140);
}

type JenisBaris = "instrumen" | "rincian" | "penanda" | "khusus" | "khususTerkunci";

/** Tulis satu baris dengan gaya, kunci sel, dan validasi tanggal sesuai jenisnya. */
function tulisBaris(ws: ExcelJS.Worksheet, nilai: unknown[], jenis: JenisBaris, opsi: { tanggalMin?: Date; tanggalMaks?: Date; pesanTanggal?: string } = {}) {
  const r = ws.addRow(nilai);
  const dapatDiisi = (k: number) =>
    (jenis === "rincian" && k >= KOLOM.kode && k <= KOLOM.target) || (jenis === "khusus" && k >= KOLOM.kode && k <= KOLOM.target);
  for (let k = 1; k <= JUDUL.length; k++) {
    const c = r.getCell(k);
    c.border = garis;
    c.alignment = { vertical: "top", wrapText: true };
    if (jenis === "instrumen") c.fill = isi(WARNA.instrumen);
    else if (jenis === "penanda") c.fill = isi(WARNA.penanda);
    else if (jenis === "khususTerkunci") c.fill = isi(WARNA.khusus);
    else if (dapatDiisi(k)) c.fill = isi(WARNA.isian);
  }
  if (jenis === "instrumen") r.font = { bold: true };
  if (jenis === "penanda") r.font = { bold: true, color: { argb: WARNA.jingga } };
  if (jenis === "rincian" || jenis === "khusus") r.getCell(KOLOM.jenis).font = { italic: true, color: { argb: WARNA.redup } };
  if ((jenis === "rincian" || jenis === "khusus") && opsi.tanggalMin && opsi.tanggalMaks) {
    r.getCell(KOLOM.batas).dataValidation = {
      type: "date", operator: "between", allowBlank: true, formulae: [opsi.tanggalMin, opsi.tanggalMaks],
      showErrorMessage: true, errorStyle: "stop", errorTitle: "Tanggal tidak sah", error: opsi.pesanTanggal ?? "Tanggal di luar jangkauan.",
      showInputMessage: true, promptTitle: jenis === "rincian" ? "Rencana tanggal" : "Batas waktu", prompt: "Tulis tanggal, mis. 15/03/2027.",
    };
  }
  r.height = tinggiBaris(nilai);
  return r;
}

export async function buatTemplat(data: IsiTemplat): Promise<Uint8Array> {
  const wb = await bukuKerjaBaru();
  wb.creator = "SI KSKK";
  wb.title = `${data.opdNama} - Templat Rencana Aksi KSKK ${data.tahun}`;
  wb.created = wb.modified = new Date(`${data.dibuat}T00:00:00Z`);
  const awalJangkau = tgl(`${data.tahun - 1}-01-01`);
  const akhirJangkau = tgl(`${data.tahun + 1}-12-31`);

  // Petunjuk singkat
  const p = wb.addWorksheet("Petunjuk", {
    properties: { tabColor: { argb: WARNA.judul } },
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
  });
  p.getColumn(1).width = 4;
  p.getColumn(2).width = 110;
  p.addRow([]);
  p.addRow(["", data.opdNama.toUpperCase()]).font = { bold: true, size: 18, color: { argb: WARNA.judul } };
  p.addRow(["", `Templat Rencana Aksi KSKK · Tahun Kerja ${data.tahun}`]).font = { bold: true, size: 14, color: { argb: WARNA.judul } };
  p.addRow(["", `Templat ini khusus untuk ${data.opdNama}. Perangkat daerah lain mengunduh templatnya sendiri.`]).font = { color: { argb: WARNA.jingga } };
  p.addRow(["", `Dibuat ${data.dibuat} oleh SI KSKK. Isi di lembar D1, D2, dst., lalu unggah kembali di menu Rencana aksi & realisasi.`]).font = { italic: true, color: { argb: WARNA.redup } };
  p.addRow([]);
  const legenda: [string, string][] = [
    [WARNA.instrumen, "Abu-abu: langkah wajib Instrumen. Batas dan target dari kabupaten. Jangan diubah atau dihapus."],
    [WARNA.isian, "Kuning: diisi OPD. Rincian tahapan dan kegiatan khusus (kolom B–G)."],
    [WARNA.khusus, "Jingga muda: kegiatan khusus yang sudah diajukan/disahkan, tidak diubah oleh unggahan."],
  ];
  for (const [w, t] of legenda) {
    const r = p.addRow(["", t]);
    r.getCell(1).fill = isi(w);
    r.getCell(1).border = garis;
  }
  p.addRow([]);
  [
    "1. Rincian tahapan: tulis di baris kuning di bawah setiap langkah Instrumen (kode, tahapan, variabel, sumber bukti, rencana tanggal, target). Butuh lebih banyak baris? Klik kanan baris kuning → Insert.",
    "   Sumber bukti rincian menjadi butir unggahan tambahan pada langkah Instrumen di atasnya (pisahkan dengan ;).",
    "   Rincian adalah rencana kerja OPD, tidak dinilai terpisah. Excel menolak rencana tanggal yang melewati batas Instrumen.",
    "2. Kegiatan khusus OPD: kegiatan teknis yang tidak ada di Instrumen. Isi di baris kuning di bawah baris jingga \"KEGIATAN KHUSUS OPD\".",
    "   Setelah diunggah, kegiatan tersimpan sebagai draf. Ajukan ke Sekretariat dari aplikasi agar disahkan. Kegiatan khusus dipantau, tidak masuk nilai KSKK.",
    "3. Baris kosong dilewati. Rincian yang dihapus dari templat juga terhapus di aplikasi saat diunggah.",
    "4. Bila ada kesalahan, tidak ada yang disimpan; aplikasi menampilkan lembar dan baris yang perlu diperbaiki.",
  ].forEach((t) => (p.addRow(["", t]).alignment = { wrapText: true, vertical: "top" }));

  for (const d of data.dimensi) {
    const ws = wb.addWorksheet(namaLembar(d.no, d.nama), {
      views: [{ state: "frozen", ySplit: 3 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
    });
    LEBAR.forEach((w, i) => (ws.getColumn(i + 1).width = w));
    ws.getColumn(KOLOM.batas).numFmt = "dd/mm/yyyy";
    ws.getColumn(KOLOM.id).hidden = true;

    const t = ws.addRow([`DIMENSI ${d.no}. ${d.nama.toUpperCase()}`]);
    t.font = { bold: true, size: 14, color: { argb: WARNA.judul } };
    const pemilik = ws.addRow([]);
    pemilik.getCell(1).value = {
      richText: [
        { text: data.opdNama, font: { bold: true, size: 13, color: { argb: WARNA.jingga } } },
        { text: ` · tahun kerja ${data.tahun} · abu-abu = Instrumen (jangan diubah/dihapus), kuning = diisi OPD`, font: { italic: true, color: { argb: WARNA.redup } } },
      ],
    };
    pemilik.getCell(KOLOM.id).value = `OPD:${data.opdId}:${data.tahun}`;
    pemilik.height = 20;
    const h = ws.addRow(JUDUL);
    h.height = 32;
    h.eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = isi(WARNA.judul);
      c.alignment = { vertical: "middle", wrapText: true };
      c.border = garis;
    });

    for (const l of d.langkah) {
      tulisBaris(ws, ["INSTRUMEN", l.kode ?? "", l.langkah, l.variabel ?? "", l.sumberBukti ?? "", l.batas ? tgl(l.batas) : (l.batasTeks ?? ""), l.target ?? "", "Wajib", l.id], "instrumen");
      const maks = l.batas ? tgl(l.batas) : akhirJangkau;
      const pesan = l.batas ? `Rencana tanggal tidak boleh melewati batas Instrumen (${l.batas.split("-").reverse().join("/")}).` : "Tanggal di luar tahun kerja.";
      for (const x of l.rincian) tulisBaris(ws, ["rincian", x.kode ?? "", x.uraian, x.variabel ?? "", x.sumberBukti ?? "", x.tanggal ? tgl(x.tanggal) : null, x.target ?? "", "", ""], "rincian", { tanggalMin: awalJangkau, tanggalMaks: maks, pesanTanggal: pesan });
      for (let i = l.rincian.length; i < Math.max(RINCIAN_KOSONG, l.rincian.length + 1); i++) {
        tulisBaris(ws, ["rincian", "", "", "", "", null, "", "", ""], "rincian", { tanggalMin: awalJangkau, tanggalMaks: maks, pesanTanggal: pesan });
      }
    }

    ws.addRow([]);
    const pn = tulisBaris(ws, [`${PENANDA_KHUSUS} · kegiatan teknis di luar Instrumen, isi baris kuning di bawah ini (kolom B–G)`, "", "", "", "", "", "", "", ""], "penanda");
    ws.mergeCells(pn.number, 1, pn.number, KOLOM.target);
    pn.height = 22;
    const pesanKhusus = `Batas waktu harus antara 1 Jan ${data.tahun - 1} dan 31 Des ${data.tahun + 1}.`;
    for (const k of d.kegiatan) {
      const terkunci = k.status === "diajukan" || k.status === "disahkan";
      tulisBaris(ws, ["khusus", k.kode ?? "", k.langkah, k.variabel ?? "", k.sumberBukti ?? "", tgl(k.batas), k.target, LABEL_STATUS[k.status] ?? k.status, k.id], terkunci ? "khususTerkunci" : "khusus", { tanggalMin: awalJangkau, tanggalMaks: akhirJangkau, pesanTanggal: pesanKhusus });
    }
    for (let i = 0; i < KHUSUS_KOSONG; i++) {
      tulisBaris(ws, ["khusus", "", "", "", "", null, "", "", ""], "khusus", { tanggalMin: awalJangkau, tanggalMaks: akhirJangkau, pesanTanggal: pesanKhusus });
    }

    // Lembar sengaja TIDAK dikunci: peringatan "protected sheet" Excel membingungkan pengguna.
    // Warna menjadi panduan; baris INSTRUMEN yang terhapus ditolak saat unggah (imporTemplat).
  }

  // Buka langsung di lembar dimensi pertama.
  wb.views = [{ x: 0, y: 0, width: 20000, height: 12000, firstSheet: 0, activeTab: data.dimensi.length ? 1 : 0, visibility: "visible" }];
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

// ---------- membaca kembali ----------

export interface RincianBaca {
  langkahId: string;
  kode: string | null;
  uraian: string;
  variabel: string | null;
  sumberBukti: string | null;
  tanggal: string | null;
  target: string | null;
  lembar: string;
  baris: number;
}
export interface KegiatanBaca {
  id: string | null;
  dimensiNo: number;
  kode: string | null;
  langkah: string;
  variabel: string | null;
  sumberBukti: string | null;
  batas: string | null;
  target: string;
  lembar: string;
  baris: number;
}
export interface GalatTemplat { lembar?: string; baris?: number; pesan: string }
/** Pemilik satu lembar: dari penanda tersembunyi, atau (templat lama) dari nama OPD di baris 2. */
export interface PemilikLembar { lembar: string; opdId: string | null; opdNama: string; tahun: number }
export interface HasilBacaTemplat {
  pemilik: PemilikLembar[];
  /** Langkah Instrumen yang ada di berkas: rinciannya diganti dengan isi berkas. */
  langkahTerbaca: string[];
  /** Dimensi lembar yang terbaca (untuk memeriksa baris INSTRUMEN yang terhapus). */
  dimensiTerbaca: number[];
  rincian: RincianBaca[];
  kegiatan: KegiatanBaca[];
  galat: GalatTemplat[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function teks(row: ExcelJS.Row, kolom: number): string {
  return (row.getCell(kolom).text ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim();
}

function tanggalSah(y: number, m: number, d: number): string | null {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}

/** Sel tanggal Excel atau teks dd/mm/yyyy / yyyy-mm-dd. */
export function bacaTanggalSel(nilai: unknown, isiTeks: string): { tanggal: string | null; galat: string | null } {
  const v = nilai && typeof nilai === "object" && "result" in nilai ? (nilai as { result: unknown }).result : nilai;
  if (v instanceof Date && !Number.isNaN(v.getTime())) return { tanggal: v.toISOString().slice(0, 10), galat: null };
  const s = isiTeks.trim();
  if (!s) return { tanggal: null, galat: null };
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  let t: string | null = null;
  if (m) t = tanggalSah(Number(m[3]), Number(m[2]), Number(m[1]));
  else if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) t = tanggalSah(Number(m[1]), Number(m[2]), Number(m[3]));
  else return { tanggal: null, galat: `"${s}" bukan tanggal (tulis mis. 15/03/2027)` };
  return t ? { tanggal: t, galat: null } : { tanggal: null, galat: `tanggal "${s}" tidak ada di kalender` };
}

export async function bacaTemplat(data: Uint8Array): Promise<HasilBacaTemplat> {
  const wb = await bukuKerjaBaru();
  const hasil: HasilBacaTemplat = { pemilik: [], langkahTerbaca: [], dimensiTerbaca: [], rincian: [], kegiatan: [], galat: [] };
  try {
    await wb.xlsx.load(Buffer.from(data.buffer, data.byteOffset, data.byteLength) as unknown as ExcelJS.Buffer);
  } catch {
    hasil.galat.push({ pesan: "Berkas tidak bisa dibaca sebagai Excel (.xlsx)." });
    return hasil;
  }

  for (const ws of wb.worksheets) {
    const judul = (ws.getRow(1).getCell(1).text ?? "").trim();
    const m = /^DIMENSI\s+(\d)\b/i.exec(judul) ?? /^D(\d)\b/.exec(ws.name);
    if (!m) continue; // lembar petunjuk atau lembar lain
    const dimensiNo = Number(m[1]);
    if (!hasil.dimensiTerbaca.includes(dimensiNo)) hasil.dimensiTerbaca.push(dimensiNo);
    const baris2 = /^(.+?) · tahun kerja (\d{4})\b/i.exec(teks(ws.getRow(2), 1));
    const tanda = /^OPD:([0-9a-f-]{36}):(\d{4})$/i.exec(teks(ws.getRow(2), KOLOM.id));
    if (tanda || baris2) hasil.pemilik.push({ lembar: ws.name, opdId: tanda?.[1]?.toLowerCase() ?? null, opdNama: baris2?.[1] ?? "perangkat daerah lain", tahun: Number((tanda ?? baris2)![2]) });
    let barisJudul = 0;
    for (let n = 1; n <= Math.min(ws.rowCount, 10); n++) if (/^jenis$/i.test(teks(ws.getRow(n), KOLOM.jenis))) { barisJudul = n; break; }
    if (!barisJudul) {
      hasil.galat.push({ lembar: ws.name, pesan: `Lembar "${ws.name}" tidak punya baris judul kolom (Jenis | Kode | …). Gunakan templat dari aplikasi.` });
      continue;
    }
    let mode: "instrumen" | "khusus" = "instrumen";
    let induk: string | null = null;

    for (let n = barisJudul + 1; n <= ws.rowCount; n++) {
      const row = ws.getRow(n);
      const jenis = teks(row, KOLOM.jenis).toUpperCase();
      const id = teks(row, KOLOM.id);
      if (jenis.startsWith(PENANDA_KHUSUS)) { mode = "khusus"; continue; }
      if (jenis === "INSTRUMEN") {
        if (!UUID.test(id)) { hasil.galat.push({ lembar: ws.name, baris: n, pesan: "ID sistem langkah Instrumen hilang atau diubah." }); induk = null; continue; }
        induk = id;
        if (!hasil.langkahTerbaca.includes(id)) hasil.langkahTerbaca.push(id);
        continue;
      }
      const isi = [KOLOM.kode, KOLOM.langkah, KOLOM.variabel, KOLOM.bukti, KOLOM.batas, KOLOM.target].map((k) => teks(row, k));
      if (isi.every((x) => !x)) continue;
      const t = bacaTanggalSel(row.getCell(KOLOM.batas).value, teks(row, KOLOM.batas));

      if (mode === "khusus" || jenis === "KHUSUS") {
        if (t.galat) hasil.galat.push({ lembar: ws.name, baris: n, pesan: `Batas waktu: ${t.galat}.` });
        hasil.kegiatan.push({
          id: UUID.test(id) ? id : null, dimensiNo, kode: teks(row, KOLOM.kode) || null, langkah: teks(row, KOLOM.langkah),
          variabel: teks(row, KOLOM.variabel) || null, sumberBukti: teks(row, KOLOM.bukti) || null, batas: t.tanggal,
          target: teks(row, KOLOM.target), lembar: ws.name, baris: n,
        });
        continue;
      }
      if (jenis && jenis !== "RINCIAN") { hasil.galat.push({ lembar: ws.name, baris: n, pesan: `Jenis "${teks(row, KOLOM.jenis)}" tidak dikenal (kosongkan untuk rincian, atau KHUSUS).` }); continue; }
      if (!induk) { hasil.galat.push({ lembar: ws.name, baris: n, pesan: "Rincian harus berada di bawah sebuah langkah INSTRUMEN." }); continue; }
      const uraian = teks(row, KOLOM.langkah);
      if (!uraian) { hasil.galat.push({ lembar: ws.name, baris: n, pesan: "Rincian tanpa uraian di kolom C." }); continue; }
      if (t.galat) { hasil.galat.push({ lembar: ws.name, baris: n, pesan: `Rencana tanggal: ${t.galat}.` }); continue; }
      hasil.rincian.push({
        langkahId: induk, kode: teks(row, KOLOM.kode) || null, uraian: uraian.slice(0, 300), variabel: teks(row, KOLOM.variabel) || null,
        sumberBukti: teks(row, KOLOM.bukti) || null, tanggal: t.tanggal, target: teks(row, KOLOM.target) || null, lembar: ws.name, baris: n,
      });
    }
  }
  if (!hasil.langkahTerbaca.length && !hasil.kegiatan.length && !hasil.galat.length) {
    hasil.galat.push({ pesan: "Tidak ada lembar dimensi yang terbaca. Gunakan templat yang diunduh dari aplikasi." });
  }
  return hasil;
}

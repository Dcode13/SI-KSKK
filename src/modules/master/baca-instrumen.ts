// Membaca berkas Excel "Instrumen Monev KSKK" menjadi subbab dan langkah katalog.
// Struktur sheet dimensi: baris judul kolom (No. | Langkah KSKK | Variabel | Sumber Bukti |
// Batas Waktu | Target Ketepatan | Realisasi…), lalu baris subbab ("A. RPJMD") dan langkah.
import type ExcelJS from "exceljs";
import { bukuKerjaBaru } from "@/core/lib/excel";
import { uraiBatas, type AturanBatas } from "./aturan-batas";

export interface SubbabBaca {
  dimensiNo: number;
  urutan: number;
  kode: string | null;
  judul: string;
}

export interface LangkahBaca {
  dimensiNo: number;
  subbabUrutan: number;
  urutan: number;
  noAsli: string | null;
  langkah: string;
  variabel: string | null;
  sumberBukti: string | null;
  batasTeks: string | null;
  targetKetepatan: string | null;
  aturan: AturanBatas;
  sheet: string;
  baris: number;
}

export interface Peringatan {
  tingkat: "galat" | "peringatan";
  pesan: string;
  dimensiNo?: number;
  baris?: number;
}

export interface HasilBacaInstrumen {
  subbab: SubbabBaca[];
  langkah: LangkahBaca[];
  peringatan: Peringatan[];
  sheetDiabaikan: string[];
}

const KOLOM = { no: 1, langkah: 2, variabel: 3, bukti: 4, batas: 5, target: 6 } as const;

/** Teks sel; sel anak dari sel gabungan dianggap kosong (exceljs mengulang nilai induknya). */
function teks(row: ExcelJS.Row, kolom: number): string {
  const cell = row.getCell(kolom);
  if (cell.isMerged && cell.master.address !== cell.address) return "";
  return (cell.text ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim();
}

const atauNull = (s: string) => (s ? s : null);

export async function bacaInstrumen(data: ArrayBuffer | Uint8Array): Promise<HasilBacaInstrumen> {
  const wb = await bukuKerjaBaru();
  try {
    const u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
    await wb.xlsx.load(Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength) as unknown as ExcelJS.Buffer);
  } catch {
    return { subbab: [], langkah: [], sheetDiabaikan: [], peringatan: [{ tingkat: "galat", pesan: "Berkas tidak bisa dibaca sebagai Excel (.xlsx)." }] };
  }

  const subbab: SubbabBaca[] = [];
  const langkah: LangkahBaca[] = [];
  const peringatan: Peringatan[] = [];
  const sheetDiabaikan: string[] = [];
  const sudah = new Map<number, string>();

  for (const ws of wb.worksheets) {
    const m = /^dim\.?\s*(\d)\b/i.exec(ws.name.trim());
    const no = m ? Number(m[1]) : NaN;
    if (!(no >= 1 && no <= 9)) {
      sheetDiabaikan.push(ws.name);
      continue;
    }
    if (sudah.has(no)) {
      peringatan.push({ tingkat: "galat", dimensiNo: no, pesan: `Dimensi ${no} muncul di dua sheet ("${sudah.get(no)}" dan "${ws.name}").` });
      continue;
    }
    sudah.set(no, ws.name);

    let barisJudul = 0;
    for (let r = 1; r <= Math.min(ws.rowCount, 15); r++) {
      if (/langkah/i.test(teks(ws.getRow(r), KOLOM.langkah))) {
        barisJudul = r;
        break;
      }
    }
    if (!barisJudul) {
      peringatan.push({ tingkat: "galat", dimensiNo: no, pesan: `Sheet "${ws.name}": baris judul kolom ("Langkah KSKK") tidak ditemukan.` });
      continue;
    }

    let subbabUrutan = 0;
    let urutan = 0;
    const tambahSubbab = (kode: string | null, judul: string) => {
      subbabUrutan++;
      subbab.push({ dimensiNo: no, urutan: subbabUrutan, kode, judul });
    };

    for (let r = barisJudul + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const a = teks(row, KOLOM.no);
      const b = teks(row, KOLOM.langkah);
      const c = teks(row, KOLOM.variabel);
      const d = teks(row, KOLOM.bukti);
      const e = teks(row, KOLOM.batas);
      const f = teks(row, KOLOM.target);

      if (!a && !b) continue;

      // Subbab: "A. RPJMD" di kolom No (sel gabungan), atau huruf di No + judul di Langkah tanpa isi lain.
      if (!b) {
        const s = /^([A-Z])\.\s*(.+)$/.exec(a);
        tambahSubbab(s ? s[1]! : null, s ? s[2]!.trim() : a);
        continue;
      }
      if (/^[A-Z]\.?$/.test(a) && !c && !d && !e && !f) {
        tambahSubbab(a.replace(".", ""), b);
        continue;
      }

      if (subbabUrutan === 0) tambahSubbab(null, "Tanpa subbab");
      urutan++;
      langkah.push({
        dimensiNo: no,
        subbabUrutan,
        urutan,
        noAsli: atauNull(a),
        langkah: b,
        variabel: atauNull(c),
        sumberBukti: atauNull(d),
        batasTeks: atauNull(e),
        targetKetepatan: atauNull(f),
        aturan: uraiBatas(e),
        sheet: ws.name,
        baris: r,
      });
    }
  }

  if (sudah.size === 0) {
    peringatan.push({ tingkat: "galat", pesan: 'Tidak ada sheet dimensi. Nama sheet harus diawali "Dim.1" sampai "Dim.9".' });
  } else {
    for (let n = 1; n <= 9; n++) {
      if (!sudah.has(n)) peringatan.push({ tingkat: "peringatan", dimensiNo: n, pesan: `Sheet Dimensi ${n} tidak ada.` });
    }
  }
  if (sudah.size > 0 && langkah.length === 0) peringatan.push({ tingkat: "galat", pesan: "Tidak ada langkah yang terbaca." });

  const kodeSubbab = new Map<string, number>();
  for (const s of subbab) {
    if (!s.kode) continue;
    const k = `${s.dimensiNo}:${s.kode}`;
    kodeSubbab.set(k, (kodeSubbab.get(k) ?? 0) + 1);
    if (kodeSubbab.get(k) === 2) {
      peringatan.push({ tingkat: "peringatan", dimensiNo: s.dimensiNo, pesan: `Kode subbab ${s.kode} dipakai lebih dari sekali di Dimensi ${s.dimensiNo}.` });
    }
  }

  return { subbab, langkah, peringatan: [...peringatan, ...periksaLangkah(langkah)], sheetDiabaikan };
}

/** Pemeriksaan isi yang juga dipakai saat menampilkan katalog tersimpan. */
export function periksaLangkah(
  daftar: readonly (Pick<LangkahBaca, "dimensiNo" | "noAsli" | "batasTeks" | "sumberBukti" | "langkah"> & { baris?: number })[],
): Peringatan[] {
  const out: Peringatan[] = [];
  const perDimensi = new Map<number, Map<string, number>>();
  for (const l of daftar) {
    const lokasi = { dimensiNo: l.dimensiNo, ...(l.baris ? { baris: l.baris } : {}) };
    if (!l.noAsli) out.push({ tingkat: "peringatan", ...lokasi, pesan: `Langkah "${l.langkah}" tidak bernomor.` });
    else {
      const m = perDimensi.get(l.dimensiNo) ?? new Map<string, number>();
      m.set(l.noAsli, (m.get(l.noAsli) ?? 0) + 1);
      perDimensi.set(l.dimensiNo, m);
    }
    if (!l.batasTeks) out.push({ tingkat: "peringatan", ...lokasi, pesan: `Langkah "${l.langkah}" tidak punya batas waktu.` });
    if (!l.sumberBukti) out.push({ tingkat: "peringatan", ...lokasi, pesan: `Langkah "${l.langkah}" tidak punya sumber bukti.` });
  }
  for (const [dim, m] of perDimensi) {
    const ganda = [...m].filter(([, n]) => n > 1).map(([no]) => no);
    if (ganda.length) {
      out.push({ tingkat: "peringatan", dimensiNo: dim, pesan: `Nomor ganda di Dimensi ${dim}: ${ganda.join(", ")}. Sistem memakai urutan baris, bukan nomor.` });
    }
  }
  return out;
}

// Form KSKK OPD (rencana kerja yang disusun OPD sendiri, mis. Form DKP) → isi templat rencana aksi.
// Murni: dipakai scripts/templat-form-dkp.ts dan tes.
//
// Tujuan setiap baris Form ditulis manusia di data Form-nya, tidak ditebak (keputusan 0003: pencocokan
// otomatis menghasilkan padanan keliru dan langkah ganda):
// - rincian: rincian tahapan di bawah satu langkah Instrumen (catatan kerja, tidak dinilai terpisah).
//   Rencana tanggal yang melewati batas Instrumen disesuaikan ke batas itu dan dilaporkan, karena
//   batas OPD tidak boleh lebih lambat dari Instrumen (keputusan 0001, IN-03).
// - khusus: kegiatan khusus OPD di dimensi aplikasi; dipantau setelah disahkan, tidak dinilai (keputusan 0004).
//
// Hasilnya diunggah OPD lewat menu Rencana aksi seperti templat biasa, jadi semua pemeriksaan impor tetap berlaku.
import type { IsiTemplat } from "./templat";
import { bacaTanggalSel } from "./templat";

export type TujuanBaris =
  /** `langkah`: penggalan nama langkah Instrumen, karena no. asli bisa ganda dalam satu dimensi. */
  | { jenis: "rincian"; dimensi: number; no: string; langkah: string }
  | { jenis: "khusus"; dimensi: number };

export interface BarisFormOpd {
  kode: string;
  tahapan: string;
  variabel: string;
  sumberBukti: string;
  /** Batas waktu (kecepatan) di Form, dd/mm/yyyy. */
  batas: string;
  target: string;
  ke: TujuanBaris;
  /** Alasan pemetaan atau koreksi atas isi Form. */
  catatan?: string;
}

export interface KelompokFormOpd {
  kode: string;
  judul: string;
  catatan?: string;
  baris: BarisFormOpd[];
}

export interface DimensiFormOpd {
  /** Nomor dimensi di Form OPD (bisa berbeda dengan nomor dimensi aplikasi). */
  no: number;
  nama: string;
  kelompok: KelompokFormOpd[];
}

export interface FormOpd {
  opdKode: string;
  judul: string;
  tahun: number;
  dimensi: DimensiFormOpd[];
}

export interface PemetaanBaris {
  dimensiForm: number;
  kelompok: string;
  kode: string;
  tahapan: string;
  jenis: "rincian" | "khusus";
  dimensiAplikasi: number;
  /** Langkah Instrumen induk (rincian); null untuk kegiatan khusus. */
  langkah: { id: string; kode: string | null; nama: string } | null;
  /** Batas di Form (ISO). */
  batasForm: string;
  /** Tanggal yang masuk templat: rencana tanggal rincian atau batas kegiatan khusus (ISO). */
  tanggal: string;
  /** Batas Instrumen yang membatasi rencana tanggal rincian; null bila tidak bertanggal tunggal. */
  batasInstrumen: string | null;
  disesuaikan: boolean;
  /** Kegiatan khusus yang sudah diajukan/disahkan tidak diubah oleh templat ini. */
  dilewati: boolean;
  catatan: string | null;
}

export interface HasilIsiForm {
  templat: IsiTemplat;
  pemetaan: PemetaanBaris[];
  galat: string[];
}

const normal = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const BISA_DIUBAH = new Set(["draf", "dikembalikan", ""]);

/** Semua baris Form dalam urutan tampil, beserta dimensi dan kelompoknya. */
export function barisForm(form: FormOpd) {
  return form.dimensi.flatMap((d) => d.kelompok.flatMap((k) => k.baris.map((b) => ({ dimensi: d, kelompok: k, baris: b }))));
}

/**
 * Masukkan isi Form ke templat OPD (hasil dataTemplat). Aman dijalankan ulang: rincian dengan kode baris
 * Form diganti, kegiatan khusus draf/dikembalikan dengan kode sama diperbarui, yang sudah diajukan/disahkan dilewati.
 * Bila `galat` tidak kosong, templat tidak boleh dipakai.
 */
export function isiTemplatDariForm(dasar: IsiTemplat, form: FormOpd): HasilIsiForm {
  const galat: string[] = [];
  const pemetaan: PemetaanBaris[] = [];
  const templat: IsiTemplat = structuredClone(dasar);
  const semua = barisForm(form);

  if (form.tahun !== templat.tahun) galat.push(`Form untuk tahun kerja ${form.tahun}, sedangkan templat ${templat.tahun}.`);
  const kodeDipakai = new Set<string>();
  for (const { baris } of semua) {
    if (kodeDipakai.has(baris.kode)) galat.push(`Kode ${baris.kode} ganda di Form.`);
    kodeDipakai.add(baris.kode);
  }

  // Rincian dari Form sebelumnya (kode sama) diganti, rincian lain buatan OPD dibiarkan.
  for (const d of templat.dimensi) for (const l of d.langkah) l.rincian = l.rincian.filter((r) => !r.kode || !kodeDipakai.has(r.kode));

  const awal = `${templat.tahun - 1}-01-01`;
  const akhir = `${templat.tahun + 1}-12-31`;

  for (const { dimensi, kelompok, baris } of semua) {
    const t = bacaTanggalSel(null, baris.batas);
    if (!t.tanggal) {
      galat.push(`${baris.kode}: batas "${baris.batas}" ${t.galat ?? "kosong"}.`);
      continue;
    }
    const batasForm = t.tanggal;
    if (batasForm < awal || batasForm > akhir) galat.push(`${baris.kode}: batas ${baris.batas} di luar tahun kerja ${templat.tahun} ± 1.`);
    if (baris.kode.length > 20) galat.push(`${baris.kode}: kode lebih dari 20 karakter.`);
    if (baris.tahapan.length < 5 || baris.tahapan.length > 300) galat.push(`${baris.kode}: tahapan harus 5–300 karakter.`);
    if (baris.target.length < 3) galat.push(`${baris.kode}: target ketepatan kosong.`);
    const dasarPemetaan = { dimensiForm: dimensi.no, kelompok: `${kelompok.kode} ${kelompok.judul}`, kode: baris.kode, tahapan: baris.tahapan, batasForm, dilewati: false, catatan: baris.catatan ?? null };

    const ke = baris.ke;
    const dim = templat.dimensi.find((x) => x.no === ke.dimensi);
    if (!dim) {
      galat.push(`${baris.kode}: dimensi ${ke.dimensi} tidak ada di templat OPD ini.`);
      continue;
    }

    if (ke.jenis === "rincian") {
      const cocok = dim.langkah.filter((l) => l.kode === ke.no && normal(l.langkah).includes(normal(ke.langkah)));
      if (cocok.length !== 1) {
        galat.push(
          cocok.length
            ? `${baris.kode}: "${ke.langkah}" cocok dengan ${cocok.length} langkah no. ${ke.no} di dimensi ${ke.dimensi}; perjelas penggalan namanya.`
            : `${baris.kode}: langkah Instrumen dimensi ${ke.dimensi} no. ${ke.no} "${ke.langkah}" tidak berlaku bagi OPD ini pada periode berjalan.`,
        );
        continue;
      }
      const l = cocok[0]!;
      const tanggal = l.batas && batasForm > l.batas ? l.batas : batasForm;
      l.rincian.push({ kode: baris.kode, uraian: baris.tahapan, variabel: baris.variabel, sumberBukti: baris.sumberBukti, tanggal, target: baris.target });
      pemetaan.push({
        ...dasarPemetaan, jenis: "rincian", dimensiAplikasi: dim.no, langkah: { id: l.id, kode: l.kode, nama: l.langkah },
        tanggal, batasInstrumen: l.batas, disesuaikan: tanggal !== batasForm,
      });
      continue;
    }

    const isi = { kode: baris.kode, langkah: baris.tahapan, variabel: baris.variabel, sumberBukti: baris.sumberBukti, batas: batasForm, target: baris.target };
    const ada = dim.kegiatan.find((k) => k.kode === baris.kode);
    let dilewati = false;
    if (!ada) dim.kegiatan.push({ id: "", status: "", ...isi });
    else if (BISA_DIUBAH.has(ada.status)) Object.assign(ada, isi);
    else dilewati = true;
    pemetaan.push({ ...dasarPemetaan, jenis: "khusus", dimensiAplikasi: dim.no, langkah: null, tanggal: batasForm, batasInstrumen: null, disesuaikan: false, dilewati });
  }

  return { templat, pemetaan, galat };
}

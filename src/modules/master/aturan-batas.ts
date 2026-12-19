// Menguraikan teks "Batas Waktu (Kecepatan)" Instrumen Monev KSKK menjadi aturan
// terstruktur, dan menghitung tanggalnya untuk satu tahun kerja.
// Murni (tanpa database), dipakai server dan tes. Jenis batas: docs/ANALISIS-SUMBER.md 3.4.
//
// Tahun kerja K = tahun kalender kegiatan. Tanggal "N-1", "tahun berjalan", dan
// "setelah TA berakhir" semuanya jatuh di tahun K; yang berbeda hanya TA yang
// disasar: N-1 → TA K+1, tahun berjalan → TA K, setelah TA berakhir → TA K-1.

import { formatTanggal, selisihHari, tambahHari } from "@/core/lib/tanggal";
import { batasRelatifUntukTahun, type PetaPeristiwa } from "./peristiwa";

export { tambahHari };

export type SatuanWaktu = "hari" | "hari_kerja" | "minggu" | "bulan";
export type PolaBerkala = "mingguan" | "bulanan" | "triwulanan" | "caturwulan" | "semesteran" | "tahunan" | "periodik";
export type ArahPeristiwa = "setelah" | "sebelum" | "saat";

export interface TenggatTanggal {
  hari: number;
  bulan: number; // 1–12
  /** TA yang disasar relatif terhadap tahun kerja: +1 (N-1), 0 (berjalan), −1 (setelah TA berakhir). */
  ta: -1 | 0 | 1;
}

export type AturanBatas =
  | { jenis: "tanggal_ta"; tenggat: TenggatTanggal[] }
  | { jenis: "relatif_peristiwa"; jumlah: number; satuan: SatuanWaktu; arah: ArahPeristiwa; peristiwa: string }
  | { jenis: "berkala"; pola: PolaBerkala; setelahAkhir?: { jumlah: number; satuan: SatuanWaktu } }
  | { jenis: "berkelanjutan" }
  | { jenis: "bersyarat"; syarat: string }
  | { jenis: "belum_dipetakan" };

export type JenisBatas = AturanBatas["jenis"];

export const LABEL_JENIS_BATAS: Record<JenisBatas, string> = {
  tanggal_ta: "Tanggal",
  relatif_peristiwa: "Setelah peristiwa",
  berkala: "Berkala",
  berkelanjutan: "Berkelanjutan",
  bersyarat: "Bersyarat",
  belum_dipetakan: "Batas belum jelas",
};

const BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
// "Agustus" → "agu"/"ags", "Desember" → "des", dst. Tiga huruf pertama cukup membedakan.
const POLA_BULAN = "(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|jun|jul|agu|ags|agt|sep|okt|nov|des)";

function nomorBulan(s: string): number {
  const k = s.toLowerCase().slice(0, 3);
  const alias: Record<string, string> = { ags: "agu", agt: "agu" };
  const i = BULAN.findIndex((b) => b.startsWith(alias[k] ?? k));
  return i + 1;
}

function taDari(teks: string): -1 | 0 | 1 {
  if (/\bN\s*-\s*1\b/i.test(teks)) return 1;
  if (/setelah\s+(TA|tahun anggaran)\b/i.test(teks)) return -1;
  return 0;
}

function satuanDari(s: string): SatuanWaktu {
  const t = s.toLowerCase();
  if (t.startsWith("hari kerja")) return "hari_kerja";
  if (t.startsWith("hari")) return "hari";
  if (t.startsWith("minggu")) return "minggu";
  return "bulan";
}

const ROMAWI: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4 };
const AKHIR_TRIWULAN = [[3, 31], [6, 30], [9, 30], [12, 31]] as const;

/** Teks bebas → aturan. Teks yang tidak dikenali → belum_dipetakan (diisi Sekretariat). */
export function uraiBatas(teksAsli: string | null | undefined): AturanBatas {
  const teks = (teksAsli ?? "").replace(/\s+/g, " ").trim();
  if (!teks) return { jenis: "belum_dipetakan" };
  const t = teks.toLowerCase();

  // 1. Bersyarat: "Jika ada pengaduan…", "Jika ada pembaruan regulasi…"
  if (/^jika\b/.test(t)) return { jenis: "bersyarat", syarat: teks.replace(/^jika\s+/i, "") };

  // 2. "Akhir triwulan II tahun berjalan"
  const tw = /akhir triwulan\s+(iv|iii|ii|i)\b/i.exec(teks);
  if (tw) {
    const [bulan, hari] = AKHIR_TRIWULAN[ROMAWI[tw[1]!.toLowerCase()]! - 1]!;
    return { jenis: "tanggal_ta", tenggat: [{ hari, bulan, ta: taDari(teks) }] };
  }

  // 3. Tanggal kalender: "15 Februari N-1", "30 Des N-1", "minggu ke-2 Januari".
  //    Semua tanggal dalam teks diambil (ada yang memuat dua tahap, mis. input dan kunci).
  const ta = taDari(teks);
  const tenggat: TenggatTanggal[] = [];
  const reTanggal = new RegExp(`(?:minggu ke-?\\s*(\\d)|(\\d{1,2}))\\s+${POLA_BULAN}\\b`, "gi");
  for (const m of teks.matchAll(reTanggal)) {
    const bulan = nomorBulan(m[3]!);
    const hari = m[1] ? Math.min(7 * Number(m[1]), 28) : Number(m[2]);
    if (bulan >= 1 && hari >= 1 && hari <= 31) tenggat.push({ hari, bulan, ta });
  }
  if (tenggat.length) return { jenis: "tanggal_ta", tenggat };

  // 4. Berkelanjutan: tidak ada tanggal, hanya ketepatan yang bisa dinilai.
  if (/berkelanjutan|sesuai kebutuhan|sesuai kondisi|^selama\b|setiap selesai/.test(t)) return { jenis: "berkelanjutan" };

  // 5. Relatif tanpa jumlah: "Setelah penetapan pemenang", "Sebelum pengumuman tender", "Saat serah terima".
  //    Diperiksa sebelum pola berkala supaya "Setelah evaluasi periodik" tidak terbaca berkala.
  const rel0 = /^(setelah|sebelum|saat)\s+(\D+)$/i.exec(teks);
  if (rel0) {
    return { jenis: "relatif_peristiwa", jumlah: 0, satuan: "hari", arah: rel0[1]!.toLowerCase() as ArahPeristiwa, peristiwa: bersihkanPeristiwa(rel0[2]!) };
  }

  // 6. Berkala: "Setiap triwulan, paling lambat tanggal 10 setelah triwulan berakhir".
  if (/setiap|triwulan|caturwulan|semester|mingguan|bulanan|akhir bulan|per tahun|periodik|berkala|kali dalam/.test(t)) {
    const pola: PolaBerkala =
      /caturwulan/.test(t) ? "caturwulan"
      : /triwulan/.test(t) ? "triwulanan"
      : /semester/.test(t) ? "semesteran"
      : /minggu/.test(t) ? "mingguan"
      : /bulan/.test(t) ? "bulanan"
      : /per tahun|setiap tahun/.test(t) ? "tahunan"
      : "periodik";
    const tgl = /tanggal\s+(\d{1,2})/.exec(t);
    const hk = /(\d+)\s*(hari kerja|hari)\s+setelah akhir/.exec(t);
    const setelahAkhir = tgl ? { jumlah: Number(tgl[1]), satuan: "hari" as const }
      : hk ? { jumlah: Number(hk[1]), satuan: satuanDari(hk[2]!) } : undefined;
    return setelahAkhir ? { jenis: "berkala", pola, setelahAkhir } : { jenis: "berkala", pola };
  }

  // 7. Relatif dengan jumlah: "15 hari setelah KDH dilantik", "≤ 14 hari kerja … sejak hasil diterima".
  const rel = /(\d+)\s*(hari kerja|hari|minggu|bulan)\b.*?\b(setelah|sejak)\s+(.+)$/i.exec(teks);
  if (rel) {
    return { jenis: "relatif_peristiwa", jumlah: Number(rel[1]), satuan: satuanDari(rel[2]!), arah: "setelah", peristiwa: bersihkanPeristiwa(rel[4]!) };
  }

  // Sisanya ("Sesuai jadwal pembahasan APBD", "Awal tahun anggaran", …) ditetapkan Sekretariat.
  return { jenis: "belum_dipetakan" };
}

function bersihkanPeristiwa(s: string): string {
  return s.replace(/\s*\(.*?\)\s*$/, "").replace(/[.;,]+$/, "").trim();
}

const SATUAN_TEKS: Record<SatuanWaktu, string> = { hari: "hari", hari_kerja: "hari kerja", minggu: "minggu", bulan: "bulan" };
const POLA_TEKS: Record<PolaBerkala, string> = {
  mingguan: "Mingguan", bulanan: "Bulanan", triwulanan: "Triwulanan", caturwulan: "Caturwulan",
  semesteran: "Semesteran", tahunan: "Tahunan", periodik: "Periodik",
};
const TA_TEKS: Record<-1 | 0 | 1, string> = { 1: "untuk TA berikutnya", 0: "TA berjalan", [-1]: "untuk TA yang lalu" };

/** Uraian singkat untuk tampilan. */
export function uraianAturan(a: AturanBatas): string {
  switch (a.jenis) {
    case "tanggal_ta":
      return a.tenggat.map((x) => `${x.hari} ${BULAN_PENDEK[x.bulan - 1]}`).join(", ") + ` (${TA_TEKS[a.tenggat[0]!.ta]})`;
    case "relatif_peristiwa":
      return a.jumlah === 0
        ? `${a.arah[0]!.toUpperCase()}${a.arah.slice(1)} ${a.peristiwa}`
        : `${a.jumlah} ${SATUAN_TEKS[a.satuan]} ${a.arah} ${a.peristiwa}`;
    case "berkala":
      return POLA_TEKS[a.pola] + (a.setelahAkhir ? `, paling lambat ${a.setelahAkhir.jumlah} ${SATUAN_TEKS[a.setelahAkhir.satuan]} setelah periode berakhir` : "");
    case "berkelanjutan":
      return "Tanpa tanggal; hanya ketepatan yang dinilai";
    case "bersyarat":
      return `Hanya jika ${a.syarat}`;
    case "belum_dipetakan":
      return "Perlu ditetapkan Sekretariat";
  }
}

/** Tanggal batas (YYYY-MM-DD) untuk tahun kerja; null bila tanggal tidak ada di tahun itu (mis. 29 Feb). */
export function tanggalTenggat(x: TenggatTanggal, tahunKerja: number): string | null {
  const d = new Date(Date.UTC(tahunKerja, x.bulan - 1, x.hari));
  if (d.getUTCMonth() !== x.bulan - 1) return null;
  return d.toISOString().slice(0, 10);
}

// ---------- status batas terhadap hari ini ----------

export type NadaBatas = "lewat" | "dekat" | "aman" | "menunggu" | "tanpa_tanggal";

export interface StatusBatas {
  nada: NadaBatas;
  label: string;
  /** Tanggal batas (YYYY-MM-DD) untuk jenis tanggal_ta; yang terakhir dipakai untuk status. */
  tanggal: string[];
}

/** Hari menjelang batas yang dianggap "mendekati". */
export const HARI_MENDEKATI = 14;

/** Nada dan label untuk satu tanggal batas, dilihat dari hariIni. */
export function statusTanggal(batas: string, hariIni: string): { nada: NadaBatas; label: string } {
  const sisa = selisihHari(hariIni, batas);
  if (sisa < 0) return { nada: "lewat", label: `Lewat ${-sisa} hari` };
  if (sisa === 0) return { nada: "dekat", label: "Batas hari ini" };
  return { nada: sisa <= HARI_MENDEKATI ? "dekat" : "aman", label: `${sisa} hari lagi` };
}

/**
 * Status batas satu langkah dalam tahun kerja, dilihat dari `hariIni` (YYYY-MM-DD).
 * Belum memperhitungkan realisasi: itu urusan modul penilaian.
 */
export function statusBatas(a: AturanBatas, tahunKerja: number, hariIni: string, peristiwa?: PetaPeristiwa): StatusBatas {
  switch (a.jenis) {
    case "tanggal_ta": {
      const tanggal = a.tenggat.map((t) => tanggalTenggat(t, tahunKerja)).filter((t): t is string => t !== null);
      const akhir = tanggal[tanggal.length - 1];
      if (!akhir) return { nada: "menunggu", label: "Tanggal tidak ada di tahun ini", tanggal };
      return { ...statusTanggal(akhir, hariIni), tanggal };
    }
    case "relatif_peristiwa": {
      const p = batasRelatifUntukTahun(a, tahunKerja, peristiwa);
      if (p.keadaan === "berlaku") return { ...statusTanggal(p.batas, hariIni), tanggal: [p.batas] };
      if (p.keadaan === "tidak_berlaku") return { nada: "tanpa_tanggal", label: `Tidak berlaku tahun ini (batas ${formatTanggal(p.batasTerdekat)})`, tanggal: [] };
      return { nada: "menunggu", label: `Menunggu tanggal: ${p.keadaan === "belum_dicatat" ? p.definisi.label : a.peristiwa}`, tanggal: [] };
    }
    case "berkala":
      return { nada: "menunggu", label: uraianAturan(a), tanggal: [] };
    case "berkelanjutan":
      return { nada: "tanpa_tanggal", label: "Berkelanjutan, tanpa tanggal", tanggal: [] };
    case "bersyarat":
      return { nada: "tanpa_tanggal", label: `Hanya jika ${a.syarat}`, tanggal: [] };
    case "belum_dipetakan":
      return { nada: "menunggu", label: "Batas belum ditetapkan Sekretariat", tanggal: [] };
  }
}

// ---------- kejadian (langkah berkala diisi sekali per periode) ----------

export interface Kejadian {
  ke: number;
  /** Mis. "Triwulan II"; null untuk langkah sekali. */
  label: string | null;
  /** Tanggal batas kejadian (YYYY-MM-DD), null bila belum bisa dihitung. */
  batas: string | null;
}

const ROMAWI_TEKS = ["I", "II", "III", "IV", "V", "VI"];
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** Bulan akhir tiap periode untuk pola yang punya periode tetap dalam setahun. */
const AKHIR_PERIODE: Partial<Record<PolaBerkala, readonly number[]>> = {
  bulanan: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  triwulanan: [3, 6, 9, 12],
  caturwulan: [4, 8, 12],
  semesteran: [6, 12],
};
const NAMA_PERIODE: Partial<Record<PolaBerkala, string>> = { triwulanan: "Triwulan", caturwulan: "Caturwulan", semesteran: "Semester" };

function akhirBulan(tahun: number, bulan: number): string {
  return new Date(Date.UTC(tahun, bulan, 0)).toISOString().slice(0, 10);
}

/**
 * Kejadian yang harus diisi OPD untuk satu langkah dalam tahun kerja. Langkah berkala dengan
 * periode tetap (bulanan, triwulanan, caturwulan, semesteran) dipecah per periode; batasnya
 * akhir periode ditambah tenggat "setelah periode berakhir" bila ada. Langkah relatif peristiwa
 * yang batasnya tidak jatuh di tahun kerja ini tidak punya kejadian (tidak berlaku). Selain itu satu kejadian.
 */
export function daftarKejadian(a: AturanBatas, tahunKerja: number, peristiwa?: PetaPeristiwa): Kejadian[] {
  if (a.jenis === "berkala") {
    const akhir = AKHIR_PERIODE[a.pola];
    if (akhir) {
      return akhir.map((bulan, i) => {
        const ujung = akhirBulan(tahunKerja, bulan);
        const s = a.setelahAkhir;
        const batas = s ? tambahHari(ujung, s.jumlah, s.satuan === "hari_kerja" ? "hari_kerja" : "hari") : ujung;
        const label = a.pola === "bulanan" ? NAMA_BULAN[i]! : `${NAMA_PERIODE[a.pola]} ${ROMAWI_TEKS[i]}`;
        return { ke: i + 1, label, batas };
      });
    }
    return [{ ke: 1, label: null, batas: null }];
  }
  if (a.jenis === "relatif_peristiwa") {
    const p = batasRelatifUntukTahun(a, tahunKerja, peristiwa);
    if (p.keadaan === "tidak_berlaku") return [];
    return [{ ke: 1, label: null, batas: p.keadaan === "berlaku" ? p.batas : null }];
  }
  if (a.jenis === "tanggal_ta") {
    const tanggal = a.tenggat.map((t) => tanggalTenggat(t, tahunKerja)).filter((t): t is string => t !== null);
    return [{ ke: 1, label: null, batas: tanggal[tanggal.length - 1] ?? null }];
  }
  return [{ ke: 1, label: null, batas: null }];
}

// Menyusun daftar langkah KSKK satu OPD (keputusan 0003: Instrumen menjadi kerangka).
// Murni: dipakai halaman rencana aksi, isian realisasi, pemeriksaan, dan tes.
//
// - Langkah Instrumen yang berlaku bagi OPD → daftar wajib, batas dan target dari Instrumen.
// - Kegiatan khusus OPD yang sudah DISAHKAN → dipantau dengan batas dan targetnya sendiri, TIDAK masuk nilai KSKK (keputusan 0004).
// Rincian tahapan OPD tidak masuk daftar ini: hanya catatan kerja di dalam langkah Instrumen.
import {
  berlakuBagiOpd,
  daftarKejadian,
  pecahBukti,
  statusBatas,
  statusTanggal,
  type AturanBatas,
  type JenisBatas,
  type Kejadian,
  type PetaPeristiwa,
  type StatusBatas,
} from "@/modules/master";

export interface KatalogSusun {
  subbab: readonly { id: string; dimensi_no: number; kode: string | null; judul: string; urutan: number }[];
  langkah: readonly {
    id: string;
    subbab_id: string;
    dimensi_no: number;
    urutan: number;
    no_asli: string | null;
    langkah: string;
    variabel: string | null;
    sumber_bukti: string | null;
    batas_teks: string | null;
    target_ketepatan: string | null;
    jenis_batas: string;
    aturan_batas: AturanBatas;
    pelaksana: string;
    opd: readonly string[];
  }[];
}

export interface KegiatanSusun {
  id: string;
  dimensi_no: number;
  kode: string | null;
  langkah: string;
  variabel: string | null;
  sumber_bukti: string | null;
  batas: string;
  target_ketepatan: string;
}

/** Rincian tahapan OPD di bawah langkah Instrumen; sumber buktinya menjadi butir unggahan tambahan. */
export interface RincianSusun {
  langkah_id: string;
  kode: string | null;
  urutan: number;
  sumber_bukti: string | null;
}

export type SumberLangkah = "instrumen" | "khusus";

const kataBukti = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
const termuat = (a: Set<string>, b: Set<string>) => [...a].every((k) => b.has(k));

/**
 * Butir bukti langkah Instrumen: butir dari Instrumen, lalu butir dari setiap rincian OPD
 * (pilihan B, 19 Des 2026). Butir rincian yang menyebut dokumen yang sama dengan butir
 * sebelumnya tidak diulang: dianggap sama bila semua kata salah satunya termuat di yang lain
 * (mis. "SK tim" dan "SK Tim Penyusun Renja").
 */
export function butirBuktiLangkah(sumberInstrumen: string | null, rincian: readonly RincianSusun[]): string[] {
  const hasil = pecahBukti(sumberInstrumen);
  const sudah = hasil.map(kataBukti);
  for (const r of [...rincian].sort((a, b) => a.urutan - b.urutan)) {
    for (const b of pecahBukti(r.sumber_bukti)) {
      const k = kataBukti(b);
      if (!k.size || sudah.some((s) => termuat(k, s) || termuat(s, k))) continue;
      sudah.push(k);
      hasil.push(r.kode ? `${b} (rincian ${r.kode})` : `${b} (rincian)`);
    }
  }
  return hasil;
}

export interface LangkahOpd {
  /** Kunci isian realisasi: id langkah katalog atau id kegiatan khusus. */
  kunci: string;
  sumber: SumberLangkah;
  /** Masuk nilai KSKK? Langkah Instrumen ya; kegiatan khusus OPD hanya dipantau (keputusan 0004). */
  dinilai: boolean;
  dimensiNo: number;
  grup: { kunci: string; kode: string | null; judul: string; jenis: SumberLangkah };
  urutan: number;
  kode: string | null;
  langkah: string;
  variabel: string | null;
  bukti: string[];
  targetKetepatan: string | null;
  batasTeks: string | null;
  jenisBatas: JenisBatas | null;
  pelaksana: string | null;
  status: StatusBatas;
  kejadian: Kejadian[];
}

export interface HasilSusun {
  langkah: LangkahOpd[];
  /** Langkah yang tidak punya kejadian di tahun kerja ini (mis. relatif pelantikan Bupati). */
  tidakBerlaku: LangkahOpd[];
}

/** Kunci grup kegiatan khusus satu dimensi (satu bagian per dimensi). */
export const kunciGrupKhusus = (dimensiNo: number) => `khusus:${dimensiNo}`;

export function susunLangkahOpd(p: {
  katalog: KatalogSusun;
  /** Kegiatan khusus OPD yang sudah DISAHKAN. */
  kegiatan: readonly KegiatanSusun[];
  /** Rincian tahapan OPD (sumber buktinya menambah butir unggahan langkah induk). */
  rincian?: readonly RincianSusun[];
  opdId: string;
  tahun: number;
  hariIni: string;
  peristiwa?: PetaPeristiwa;
}): HasilSusun {
  const { katalog, kegiatan, opdId, tahun, hariIni, peristiwa } = p;
  const rincianPer = new Map<string, RincianSusun[]>();
  for (const r of p.rincian ?? []) rincianPer.set(r.langkah_id, [...(rincianPer.get(r.langkah_id) ?? []), r]);
  const subbabById = new Map(katalog.subbab.map((s) => [s.id, s]));
  const semua: LangkahOpd[] = [];

  for (const l of katalog.langkah) {
    if (!berlakuBagiOpd(l.pelaksana as Parameters<typeof berlakuBagiOpd>[0], l.opd, [opdId])) continue;
    const sb = subbabById.get(l.subbab_id);
    semua.push({
      kunci: l.id, sumber: "instrumen", dinilai: true, dimensiNo: l.dimensi_no,
      grup: { kunci: `instrumen:${l.subbab_id}`, kode: sb?.kode ?? null, judul: sb?.judul ?? `Dimensi ${l.dimensi_no}`, jenis: "instrumen" },
      urutan: (sb?.urutan ?? 0) * 1000 + l.urutan,
      kode: l.no_asli, langkah: l.langkah, variabel: l.variabel, bukti: butirBuktiLangkah(l.sumber_bukti, rincianPer.get(l.id) ?? []),
      targetKetepatan: l.target_ketepatan, batasTeks: l.batas_teks, jenisBatas: l.jenis_batas as JenisBatas, pelaksana: l.pelaksana,
      status: statusBatas(l.aturan_batas, tahun, hariIni, peristiwa),
      kejadian: daftarKejadian(l.aturan_batas, tahun, peristiwa),
    });
  }

  kegiatan.forEach((k, i) => {
    semua.push({
      kunci: k.id, sumber: "khusus", dinilai: false, dimensiNo: k.dimensi_no,
      grup: { kunci: kunciGrupKhusus(k.dimensi_no), kode: null, judul: "Kegiatan khusus OPD (pemantauan)", jenis: "khusus" },
      urutan: 1_000_000 + i,
      kode: k.kode, langkah: k.langkah, variabel: k.variabel, bukti: pecahBukti(k.sumber_bukti),
      targetKetepatan: k.target_ketepatan, batasTeks: null, jenisBatas: null, pelaksana: null,
      status: { ...statusTanggal(k.batas, hariIni), tanggal: [k.batas] },
      kejadian: [{ ke: 1, label: null, batas: k.batas }],
    });
  });

  semua.sort((a, b) => a.dimensiNo - b.dimensiNo || a.urutan - b.urutan);
  return { langkah: semua.filter((l) => l.kejadian.length > 0), tidakBerlaku: semua.filter((l) => l.kejadian.length === 0) };
}

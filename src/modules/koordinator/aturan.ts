// Aturan Koordinator dimensi (KO-01 s.d. KO-05). Murni: dipakai server, layar, dan tes.
import { formatTanggal, selisihHari } from "@/core/lib/tanggal";

/** KO-01: nilai langkah di bawah ini dianggap bermasalah. */
export const NILAI_BERMASALAH = 75;
/** KO-03: OPD dengan nilai dimensi di bawah ini perlu perhatian. */
export const NILAI_DIMENSI_RENDAH = 55;

export type Sebab = "lewat" | "dikembalikan" | "nilai_rendah";
export const LABEL_SEBAB: Record<Sebab, string> = { lewat: "Lewat batas", dikembalikan: "Dikembalikan", nilai_rendah: `Nilai di bawah ${NILAI_BERMASALAH}` };

export interface KeadaanIsian {
  status: "draf" | "diajukan" | "diperiksa" | "dikembalikan" | "terverifikasi" | null;
  batas: string | null;
  nilai: number | null;
  /** false untuk kegiatan khusus (pemantauan): nilainya tidak dipakai, batasnya tetap dipantau. */
  dinilai: boolean;
}

/** Sebab satu isian bermasalah (bisa lebih dari satu), kosong bila tidak bermasalah. */
export function sebabBermasalah(x: KeadaanIsian, hariIni: string): Sebab[] {
  const hasil: Sebab[] = [];
  const belumDikirim = x.status === null || x.status === "draf" || x.status === "dikembalikan";
  if (belumDikirim && x.batas && selisihHari(x.batas, hariIni) > 0) hasil.push("lewat");
  if (x.status === "dikembalikan") hasil.push("dikembalikan");
  if (x.status === "terverifikasi" && x.dinilai && x.nilai !== null && x.nilai < NILAI_BERMASALAH) hasil.push("nilai_rendah");
  return hasil;
}

/** KO-05: isian awal register masalah dari langkah yang bermasalah. */
export function drafMasalah(p: {
  kode: string | null; langkah: string; kejadianLabel: string | null; opdNama: string; sebab: readonly Sebab[]; batas: string | null; nilai: number | null; catatanKembali: string | null;
}): { judul: string; penyebab: string } {
  const uraian: Record<Sebab, string> = {
    lewat: `Belum dikirim, melewati batas${p.batas ? ` ${formatTanggal(p.batas)}` : ""}.`,
    dikembalikan: `Dikembalikan Sekretariat${p.catatanKembali ? `: ${p.catatanKembali}` : "."}`,
    nilai_rendah: `Nilai langkah ${p.nilai ?? "–"}, di bawah ${NILAI_BERMASALAH}.`,
  };
  return {
    judul: `${p.kode ? `${p.kode}. ` : ""}${p.langkah}${p.kejadianLabel ? ` (${p.kejadianLabel})` : ""}`.slice(0, 200),
    penyebab: p.sebab.length ? `${p.opdNama}: ${p.sebab.map((s) => uraian[s]).join(" ")}`.slice(0, 2000) : "",
  };
}

export type StatusMasalah = "terbuka" | "dalam_penanganan" | "selesai";
export const LABEL_MASALAH: Record<StatusMasalah, string> = { terbuka: "Terbuka", dalam_penanganan: "Dalam penanganan", selesai: "Selesai" };

export const WARNA_MASALAH: Record<StatusMasalah, string> = { terbuka: "bg-bahaya-1 text-bahaya", dalam_penanganan: "bg-[#fef3c7] text-waspada", selesai: "bg-sukses-1 text-sukses" };

/** KO-04: terbuka → dalam penanganan → selesai; yang selesai bisa dibuka lagi dengan alasan. */
const LANJUT: Record<StatusMasalah, StatusMasalah> = { terbuka: "dalam_penanganan", dalam_penanganan: "selesai", selesai: "dalam_penanganan" };
export const bolehPindah = (dari: StatusMasalah, ke: StatusMasalah) => LANJUT[dari] === ke;

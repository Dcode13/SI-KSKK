// Status isian realisasi (mesin status: docs/ANALISIS-PROTOTIPE.md bagian 3, keputusan 0002).
export type StatusRealisasi = "draf" | "diajukan" | "diperiksa" | "dikembalikan" | "terverifikasi";

export const LABEL_STATUS: Record<StatusRealisasi | "belum", string> = {
  belum: "Belum diisi",
  draf: "Draf",
  diajukan: "Menunggu pemeriksaan",
  diperiksa: "Menunggu penetapan",
  dikembalikan: "Dikembalikan",
  terverifikasi: "Terverifikasi",
};

/** OPD hanya boleh mengubah isian saat draf atau dikembalikan (ST-03). */
export const bisaDiubahOpd = (s: StatusRealisasi | null | undefined) => !s || s === "draf" || s === "dikembalikan";

/** Pengajuan bisa ditarik kembali selama Sekretariat belum memeriksa. */
export const bisaDitarik = (s: StatusRealisasi | null | undefined) => s === "diajukan";

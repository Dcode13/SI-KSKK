// Alur rekomendasi ke Bupati melalui Sekda (keputusan 0008). Murni: satu tabel aturan dipakai
// service, layar, dan tes.
import type { KodePeran } from "@/core/auth/peran";

export type StatusRekomendasi = "di_ketua" | "ditindaklanjuti" | "dirapatkan" | "di_pengarah" | "diputuskan" | "kajian" | "diarsipkan" | "ditarik";
export type Keputusan = "setuju" | "setuju_catatan" | "tolak" | "kajian";
export type Urgensi = "biasa" | "segera" | "sangat_segera";

export const LABEL_URGENSI: Record<Urgensi, string> = { biasa: "Biasa", segera: "Segera", sangat_segera: "Sangat segera" };
export const LABEL_KEPUTUSAN: Record<Keputusan, string> = { setuju: "Disetujui", setuju_catatan: "Disetujui dengan catatan", tolak: "Ditolak", kajian: "Perlu kajian lanjutan" };
const LABEL_STATUS: Record<StatusRekomendasi, string> = {
  di_ketua: "Di meja Sekda", ditindaklanjuti: "Ditindaklanjuti Koordinator", dirapatkan: "Dibahas dalam rapat", di_pengarah: "Menunggu keputusan Bupati",
  diputuskan: "Sudah diputuskan", kajian: "Perlu kajian lanjutan", diarsipkan: "Diarsipkan Sekda", ditarik: "Ditarik kembali",
};
export const labelStatus = (s: StatusRekomendasi, k: Keputusan | null) => (s === "diputuskan" && k ? `${LABEL_KEPUTUSAN[k]} Bupati`.replace("dengan catatan Bupati", "Bupati dengan catatan") : LABEL_STATUS[s]);

/** Status yang masih berjalan: tetap tampil walau periodenya sudah berganti. */
export const BERJALAN: readonly StatusRekomendasi[] = ["di_ketua", "ditindaklanjuti", "dirapatkan", "di_pengarah", "kajian"];

export type AksiRekomendasi = "tarik" | "kirim-kajian" | "teruskan" | "tindak-koordinator" | "rapat" | "arsip" | "setuju" | "setuju-catatan" | "tolak" | "kajian";

interface AturanAksi {
  peran: KodePeran;
  dari: readonly StatusRekomendasi[];
  ke: StatusRekomendasi;
  keputusan?: Keputusan;
  /** Catatan minimal 10 karakter: penerima perlu tahu alasan atau isinya. */
  wajibCatatan: boolean;
  label: string;
  isi: string;
}
const MEJA_KETUA = ["di_ketua", "ditindaklanjuti", "dirapatkan"] as const;

export const ATURAN: Record<AksiRekomendasi, AturanAksi> = {
  teruskan: { peran: "ketua", dari: MEJA_KETUA, ke: "di_pengarah", wajibCatatan: false, label: "Teruskan kepada Bupati", isi: "Bupati memutuskan usulan ini." },
  rapat: { peran: "ketua", dari: ["di_ketua", "ditindaklanjuti"], ke: "dirapatkan", wajibCatatan: false, label: "Bahas dalam rapat", isi: "Dibahas di rapat Tim atau TAPD dulu. Setelah itu masih bisa diteruskan." },
  "tindak-koordinator": { peran: "ketua", dari: ["di_ketua", "dirapatkan"], ke: "ditindaklanjuti", wajibCatatan: true, label: "Tindak lanjuti oleh Koordinator", isi: "Cukup diselesaikan di tingkat dimensi." },
  arsip: { peran: "ketua", dari: MEJA_KETUA, ke: "diarsipkan", wajibCatatan: true, label: "Arsipkan", isi: "Tidak dilanjutkan. Tulis alasannya." },
  setuju: { peran: "pengarah", dari: ["di_pengarah"], ke: "diputuskan", keputusan: "setuju", wajibCatatan: false, label: "Setujui", isi: "Usulan dijalankan seperti yang diajukan." },
  "setuju-catatan": { peran: "pengarah", dari: ["di_pengarah"], ke: "diputuskan", keputusan: "setuju_catatan", wajibCatatan: true, label: "Setujui dengan catatan", isi: "Dijalankan dengan syarat atau perubahan yang Anda tulis." },
  kajian: { peran: "pengarah", dari: ["di_pengarah"], ke: "kajian", keputusan: "kajian", wajibCatatan: true, label: "Minta kajian lanjutan", isi: "Kembali ke Koordinator untuk dikaji, lalu naik lagi lewat Sekda." },
  tolak: { peran: "pengarah", dari: ["di_pengarah"], ke: "diputuskan", keputusan: "tolak", wajibCatatan: true, label: "Tolak", isi: "Usulan tidak dijalankan. Tulis alasannya." },
  "kirim-kajian": { peran: "koordinator", dari: ["kajian"], ke: "di_ketua", wajibCatatan: true, label: "Kirim hasil kajian", isi: "Hasil kajian dikirim ke Sekda." },
  tarik: { peran: "koordinator", dari: ["di_ketua"], ke: "ditarik", wajibCatatan: false, label: "Tarik kembali", isi: "Batalkan selama Sekda belum memutuskan." },
};
export const CATATAN_MIN = 10;

/** Tindakan yang boleh dilakukan peran ini sekarang. Yang sudah pernah sampai ke Bupati tidak bisa ditarik. */
export function aksiTersedia(peran: KodePeran, r: { status: StatusRekomendasi; pernahDiteruskan: boolean }): AksiRekomendasi[] {
  return (Object.keys(ATURAN) as AksiRekomendasi[]).filter((a) => ATURAN[a].peran === peran && ATURAN[a].dari.includes(r.status) && !(a === "tarik" && r.pernahDiteruskan));
}

export const LABEL_JEJAK: Record<string, string> = {
  kirim: "Mengirim rekomendasi", tarik: "Menarik kembali", "kirim-kajian": "Mengirim hasil kajian", teruskan: "Meneruskan kepada Bupati", rapat: "Membawa ke rapat",
  "tindak-koordinator": "Menugaskan Koordinator menindaklanjuti", arsip: "Mengarsipkan", setuju: "Menyetujui", "setuju-catatan": "Menyetujui dengan catatan",
  kajian: "Meminta kajian lanjutan", tolak: "Menolak",
};

export interface DasarData { capaian: number; rata: number | null; bermasalah: number; masalahTerbuka: number; posisi: string }

// Arahan Ketua Tim (keputusan 0009). Murni: dipakai service, layar, dan tes.

export type Penerima = "koordinator" | "sekretaris" | "sekretariat" | "opd";
export type StatusArahan = "terbuka" | "dilaporkan" | "selesai" | "dibatalkan";
export const LABEL_ARAHAN: Record<StatusArahan, string> = { terbuka: "Perlu dikerjakan", dilaporkan: "Dilaporkan, menunggu Sekda", selesai: "Selesai", dibatalkan: "Dibatalkan" };

export type AksiArahan = "lapor" | "tutup" | "kembalikan" | "batalkan";
interface Aturan { pihak: "penerima" | "ketua"; dari: readonly StatusArahan[]; ke: StatusArahan; wajibCatatan: boolean; label: string; isi: string }

/** K-6: penerima hanya bisa melapor; yang menutup selalu Sekda. */
export const ATURAN_ARAHAN: Record<AksiArahan, Aturan> = {
  lapor: { pihak: "penerima", dari: ["terbuka"], ke: "dilaporkan", wajibCatatan: true, label: "Laporkan selesai", isi: "Tulis apa yang sudah dikerjakan. Sekda memeriksa lalu menutup arahan ini." },
  tutup: { pihak: "ketua", dari: ["dilaporkan"], ke: "selesai", wajibCatatan: false, label: "Nyatakan selesai", isi: "Laporannya cukup. Arahan ditutup dan tidak bisa diubah lagi." },
  kembalikan: { pihak: "ketua", dari: ["dilaporkan"], ke: "terbuka", wajibCatatan: true, label: "Kembalikan", isi: "Laporannya belum cukup. Tulis apa yang kurang." },
  batalkan: { pihak: "ketua", dari: ["terbuka", "dilaporkan"], ke: "dibatalkan", wajibCatatan: true, label: "Batalkan arahan", isi: "Arahan tidak jadi atau salah kirim." },
};
export const aksiArahan = (pihak: "penerima" | "ketua", status: StatusArahan) =>
  (Object.keys(ATURAN_ARAHAN) as AksiArahan[]).filter((a) => ATURAN_ARAHAN[a].pihak === pihak && ATURAN_ARAHAN[a].dari.includes(status));

export const LABEL_JEJAK_ARAHAN: Record<string, string> = { buat: "Memberi arahan", lapor: "Melaporkan hasil", tutup: "Menutup arahan", kembalikan: "Mengembalikan laporan", batalkan: "Membatalkan arahan" };

/** Penerima sebagai teks formulir: "sekretaris", "sekretariat", "koordinator:3", "opd:<uuid>" (AR-01: bukan nama bebas). */
export function bacaPenerima(s: string): { penerima: Penerima; dimensiNo: number | null; opdId: string | null } | null {
  if (s === "sekretaris" || s === "sekretariat") return { penerima: s, dimensiNo: null, opdId: null };
  const k = /^koordinator:([1-9])$/.exec(s);
  if (k) return { penerima: "koordinator", dimensiNo: Number(k[1]), opdId: null };
  const o = /^opd:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(s);
  return o ? { penerima: "opd", dimensiNo: null, opdId: o[1]!.toLowerCase() } : null;
}

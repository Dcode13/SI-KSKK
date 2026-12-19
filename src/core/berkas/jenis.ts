// Deteksi jenis berkas dari byte awal isinya (bukan dari nama/ekstensi yang dikirim peramban).
// Murni, dipakai server dan tes.

export interface JenisBerkas {
  mime: string;
  ekstensi: string;
  label: string;
}

export const JENIS_DIIZINKAN = {
  pdf: { mime: "application/pdf", ekstensi: "pdf", label: "PDF" },
  png: { mime: "image/png", ekstensi: "png", label: "Gambar PNG" },
  jpg: { mime: "image/jpeg", ekstensi: "jpg", label: "Gambar JPG" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ekstensi: "docx", label: "Word" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ekstensi: "xlsx", label: "Excel" },
} as const satisfies Record<string, JenisBerkas>;

export const UKURAN_MAKS_BERKAS = 10 * 1024 * 1024;

const mulaiDengan = (b: Uint8Array, tanda: readonly number[], dari = 0) => tanda.every((x, i) => b[dari + i] === x);

/**
 * Jenis berkas bila diizinkan, atau null. Word/Excel (OOXML) adalah ZIP: dibedakan dari
 * ekstensi nama berkas, tetapi hanya bila isinya memang ZIP.
 */
export function deteksiJenis(isi: Uint8Array, namaAsli: string): JenisBerkas | null {
  if (mulaiDengan(isi, [0x25, 0x50, 0x44, 0x46, 0x2d])) return JENIS_DIIZINKAN.pdf; // %PDF-
  if (mulaiDengan(isi, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return JENIS_DIIZINKAN.png;
  if (mulaiDengan(isi, [0xff, 0xd8, 0xff])) return JENIS_DIIZINKAN.jpg;
  if (mulaiDengan(isi, [0x50, 0x4b, 0x03, 0x04])) {
    const ext = namaAsli.toLowerCase().split(".").pop();
    if (ext === "docx") return JENIS_DIIZINKAN.docx;
    if (ext === "xlsx") return JENIS_DIIZINKAN.xlsx;
  }
  return null;
}

/** Nama berkas untuk ditampilkan/diunduh: tanpa jalur dan karakter kendali, maks 150 karakter. */
export function bersihkanNama(nama: string): string {
  const dasar = nama.split(/[\\/]/).pop() ?? "berkas";
  const bersih = dasar.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, "_").trim();
  return (bersih || "berkas").slice(0, 150);
}

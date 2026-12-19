import { z } from "zod";

const uuid = z.uuid("Data tidak dikenal.");
const opsional = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} karakter.`).transform((s) => s || null);

export const skemaRekomendasi = z.object({
  opdId: uuid,
  kunci: uuid,
  isi: z.string().trim().min(10, "Tulis rekomendasi minimal 10 karakter.").max(2000, "Maksimal 2000 karakter."),
});
export type InputRekomendasi = z.infer<typeof skemaRekomendasi>;

export const skemaMasalah = z.object({
  id: z.union([z.literal("").transform(() => null), uuid]),
  dimensiNo: z.coerce.number().int().min(1).max(9),
  judul: z.string().trim().min(5, "Judul minimal 5 karakter.").max(200, "Maksimal 200 karakter."),
  opdIds: z.array(uuid).min(1, "Pilih minimal satu perangkat daerah.").transform((x) => [...new Set(x)]),
  penyebab: z.string().trim().min(5, "Penyebab minimal 5 karakter.").max(2000, "Maksimal 2000 karakter."),
  tindakLanjut: opsional(2000),
  penanggungJawab: opsional(200),
  tenggat: z.union([z.literal("").transform(() => null), z.iso.date("Tanggal tidak sah.")]),
  lintasSektor: z.boolean(),
  /** "opdId:kunci:kejadian" bila dicatat dari pantauan; hanya dipakai saat membuat. */
  asal: z.string().max(90).transform((s) => s || null),
});
export type InputMasalah = z.infer<typeof skemaMasalah>;

export const skemaStatusMasalah = z.object({
  id: uuid,
  ke: z.enum(["dalam_penanganan", "selesai"]),
  catatan: opsional(2000),
});
export type InputStatusMasalah = z.infer<typeof skemaStatusMasalah>;

/** Catatan yang baru dibuka di layar (JSON dari peramban). */
export const skemaDibaca = z.array(z.object({ jenis: z.enum(["masalah", "rekomendasi"]), id: uuid, versi: z.number().int().min(1) })).max(50);

const ASAL = /^([0-9a-f-]{36}):([0-9a-f-]{36}):(\d{1,3})$/i;
/** Alamat satu isian: OPD, langkah, dan kejadiannya. */
export function bacaAsal(s: string | null | undefined): { opdId: string; kunci: string; ke: number } | null {
  const m = s ? ASAL.exec(s) : null;
  return m && z.uuid().safeParse(m[1]).success && z.uuid().safeParse(m[2]).success ? { opdId: m[1]!, kunci: m[2]!, ke: Number(m[3]) } : null;
}

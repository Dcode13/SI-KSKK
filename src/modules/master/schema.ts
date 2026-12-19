import { z } from "zod";

export const UKURAN_MAKS_INSTRUMEN = 5 * 1024 * 1024;

export const skemaImporKatalog = z.object({
  nama: z.string().trim().min(3, "Isi nama versi, mis. \"Instrumen Monev KSKK 2026\".").max(120, "Nama terlalu panjang."),
  dasarHukum: z.string().trim().max(200, "Terlalu panjang.").optional().transform((s) => s || null),
  berkas: z
    .custom<File>((v) => typeof File !== "undefined" && v instanceof File && v.size > 0, "Pilih berkas Excel Instrumen.")
    .refine((f) => /\.xlsx$/i.test(f.name), "Berkas harus berformat .xlsx.")
    .refine((f) => f.size <= UKURAN_MAKS_INSTRUMEN, "Ukuran berkas maksimal 5 MB."),
});
export type InputImporKatalog = z.infer<typeof skemaImporKatalog>;

export const skemaTahun = z.coerce
  .number({ error: "Isi tahun." })
  .int("Tahun harus bilangan bulat.")
  .min(2020, "Tahun minimal 2020.")
  .max(2100, "Tahun maksimal 2100.");

export const skemaId = z.uuid("Data tidak dikenal.");

export const skemaPeristiwa = z.object({
  kunci: z.string().regex(/^[a-z_]{3,40}$/, "Peristiwa tidak dikenal."),
  tanggal: z.iso.date("Isi tanggal peristiwa."),
  catatan: z.string().trim().max(300, "Catatan maksimal 300 karakter.").transform((s) => s || null),
});
export type InputPeristiwa = z.infer<typeof skemaPeristiwa>;

export const skemaPelaksana = z.object({
  versiId: z.uuid("Data tidak dikenal."),
  dimensiNo: z.coerce.number().int().min(1).max(9),
  baris: z
    .array(
      z.object({
        id: z.uuid(),
        pelaksana: z.enum(["semua_opd", "opd_tertentu", "kabupaten", "belum_ditentukan"]),
        opd: z.array(z.uuid()).max(100),
      }),
    )
    .max(500),
});
export type InputPelaksana = z.infer<typeof skemaPelaksana>;

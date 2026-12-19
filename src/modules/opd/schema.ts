import { z } from "zod";

export const skemaId = z.uuid("Data tidak dikenal.");
export const skemaOpd = z.object({
  id: skemaId,
  nama: z.string().trim().transform((s) => s.replace(/\s+/g, " ")).pipe(z.string().min(5, "Nama minimal 5 karakter.").max(150, "Maksimal 150 karakter.")),
  singkatan: z.string().trim().max(40, "Maksimal 40 karakter.").transform((s) => s || null),
  kode: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,30}$/, "Kode 2–30 karakter: huruf kecil, angka, atau strip."),
});
export type InputOpd = z.infer<typeof skemaOpd>;

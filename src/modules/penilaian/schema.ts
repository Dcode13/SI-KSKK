import { z } from "zod";

const kunci = {
  opdId: z.uuid("Data tidak dikenal."),
  langkahId: z.uuid("Data tidak dikenal."),
  kejadian: z.coerce.number().int().min(1).max(53),
};

export const skemaKunciRealisasi = z.object(kunci);
export type KunciRealisasi = z.infer<typeof skemaKunciRealisasi>;

export const skemaIsian = z.object({
  ...kunci,
  tglRealisasi: z.union([z.iso.date("Tanggal tidak sah."), z.literal("")]).transform((s) => s || null),
  tautan: z
    .string()
    .trim()
    .max(500, "Tautan terlalu panjang.")
    .refine((s) => s === "" || /^https?:\/\/\S+$/i.test(s), "Tautan harus diawali http:// atau https://")
    .transform((s) => s || null),
  keterangan: z.string().trim().max(2000, "Keterangan maksimal 2.000 karakter.").transform((s) => s || null),
  ajukan: z.boolean(),
});
export type InputIsian = z.infer<typeof skemaIsian>;

export const skemaSlot = z.object({ ...kunci, slot: z.coerce.number().int().min(1).max(50) });
export type InputSlot = z.infer<typeof skemaSlot>;

// ---------- pemeriksaan berkas oleh Sekretariat (ST-05, ST-06) ----------

export const CATATAN_KEMBALI_MIN = 10;

export const skemaPeriksa = z.discriminatedUnion("keputusan", [
  z.object({
    keputusan: z.literal("teruskan"),
    realisasiId: z.uuid("Data tidak dikenal."),
    ketepatan: z.coerce.number().pipe(z.union([z.literal(0), z.literal(50), z.literal(100)], { error: "Pilih usulan ketepatan 100, 50, atau 0." })),
    catatan: z.string().trim().max(2000, "Catatan maksimal 2.000 karakter.").transform((s) => s || null),
  }),
  z.object({
    keputusan: z.literal("kembalikan"),
    realisasiId: z.uuid("Data tidak dikenal."),
    catatan: z
      .string()
      .trim()
      .min(CATATAN_KEMBALI_MIN, `Tulis catatan pengembalian minimal ${CATATAN_KEMBALI_MIN} karakter, supaya OPD tahu apa yang harus diperbaiki.`)
      .max(2000, "Catatan maksimal 2.000 karakter."),
  }),
]);
export type InputPeriksa = z.infer<typeof skemaPeriksa>;

// ---------- penetapan nilai oleh Sekretaris (ST-07, ST-08) ----------

export const skemaPenetapan = z.discriminatedUnion("keputusan", [
  z.object({
    keputusan: z.literal("tetapkan"),
    realisasiId: z.uuid("Data tidak dikenal."),
    ketepatan: z.coerce.number().pipe(z.union([z.literal(0), z.literal(50), z.literal(100)], { error: "Pilih ketepatan akhir 100, 50, atau 0." })),
    catatan: z.string().trim().max(2000, "Catatan maksimal 2.000 karakter.").transform((s) => s || null),
  }),
  z.object({
    keputusan: z.literal("kembalikan"),
    realisasiId: z.uuid("Data tidak dikenal."),
    catatan: z
      .string()
      .trim()
      .min(CATATAN_KEMBALI_MIN, `Tulis catatan untuk Sekretariat minimal ${CATATAN_KEMBALI_MIN} karakter.`)
      .max(2000, "Catatan maksimal 2.000 karakter."),
  }),
]);
export type InputPenetapan = z.infer<typeof skemaPenetapan>;

import { z } from "zod";
import { ATURAN_ARAHAN, type AksiArahan } from "./arahan-aturan";
import { ATURAN, type AksiRekomendasi } from "./aturan";

const uuid = z.uuid("Data tidak dikenal.");
const uuidOpsional = z.union([z.literal("").transform(() => null), uuid]);

export const skemaKirim = z.object({
  dimensiNo: z.coerce.number().int().min(1).max(9),
  isu: z.string().trim().min(5, "Tulis isunya, minimal 5 karakter.").max(200, "Maksimal 200 karakter."),
  usulan: z.string().trim().min(10, "Tulis usulannya, minimal 10 karakter.").max(5000, "Maksimal 5000 karakter."),
  urgensi: z.enum(["biasa", "segera", "sangat_segera"], "Pilih urgensi."),
  masalahId: uuidOpsional,
});
export type InputKirim = z.infer<typeof skemaKirim>;

export const skemaTindak = z.object({
  id: uuid,
  versi: z.coerce.number().int().min(1),
  aksi: z.enum(Object.keys(ATURAN) as [AksiRekomendasi, ...AksiRekomendasi[]], "Pilih salah satu keputusan."),
  catatan: z.string().trim().max(5000, "Maksimal 5000 karakter.").transform((s) => s || null),
});
export type InputTindak = z.infer<typeof skemaTindak>;

export const skemaDilihat = z.object({ id: uuid, versi: z.number().int().min(1) });

export const skemaArahan = z.object({
  judul: z.string().trim().min(5, "Judul minimal 5 karakter.").max(200, "Maksimal 200 karakter."),
  isi: z.string().trim().min(10, "Tulis arahannya, minimal 10 karakter.").max(5000, "Maksimal 5000 karakter."),
  penerima: z.array(z.string().max(60)).min(1, "Pilih minimal satu penerima.").max(40).transform((x) => [...new Set(x)]),
  tenggat: z.iso.date("Isi tenggat."),
  rekomendasiId: uuidOpsional,
});
export type InputArahan = z.infer<typeof skemaArahan>;

export const skemaTindakArahan = z.object({
  id: uuid,
  versi: z.coerce.number().int().min(1),
  aksi: z.enum(Object.keys(ATURAN_ARAHAN) as [AksiArahan, ...AksiArahan[]], "Pilih salah satu tindakan."),
  catatan: z.string().trim().max(5000, "Maksimal 5000 karakter.").transform((s) => s || null),
  tenggat: z.union([z.literal("").transform(() => null), z.iso.date("Tanggal tidak sah.")]),
});
export type InputTindakArahan = z.infer<typeof skemaTindakArahan>;

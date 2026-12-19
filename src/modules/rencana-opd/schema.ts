import { z } from "zod";

const uuid = z.uuid("Data tidak dikenal.");
const teks = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} karakter.`);
const opsional = (maks: number) => teks(maks).transform((s) => s || null);

export const skemaKegiatan = z.object({
  id: z.union([uuid, z.literal("")]).transform((s) => s || null),
  opdId: uuid,
  dimensiNo: z.coerce.number().int().min(1, "Pilih dimensi.").max(9),
  kode: opsional(20),
  langkah: teks(300).min(5, "Tulis nama kegiatan (minimal 5 karakter)."),
  variabel: opsional(500),
  sumberBukti: opsional(500),
  batas: z.iso.date("Isi batas waktu."),
  targetKetepatan: teks(500).min(3, "Tulis target ketepatan: hasil apa yang dianggap tepat."),
});
export type InputKegiatan = z.infer<typeof skemaKegiatan>;

export const skemaPutusan = z.object({
  id: uuid,
  keputusan: z.enum(["sahkan", "kembalikan"]),
  catatan: opsional(2000),
});
export type InputPutusan = z.infer<typeof skemaPutusan>;

export const skemaRincian = z.object({
  opdId: uuid,
  langkahId: uuid,
  kode: opsional(20),
  uraian: teks(300).min(3, "Tulis uraian tahapan."),
  variabel: opsional(500),
  sumberBukti: opsional(500),
  target: opsional(500),
  tanggal: z.union([z.iso.date("Tanggal tidak sah."), z.literal("")]).transform((s) => s || null),
});
export type InputRincian = z.infer<typeof skemaRincian>;

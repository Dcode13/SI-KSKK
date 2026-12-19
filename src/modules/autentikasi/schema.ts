import { z } from "zod";
import { KEBIJAKAN } from "@/core/auth/kebijakan";

export const skemaMasuk = z.object({
  pengenal: z.string().trim().min(1, "Isi email, NIP, atau username.").max(60, "Email, NIP, atau username terlalu panjang."),
  sandi: z.string().min(1, "Isi kata sandi.").max(200, "Kata sandi terlalu panjang."),
});
export type InputMasuk = z.infer<typeof skemaMasuk>;

export const skemaGantiSandi = z
  .object({
    sandiLama: z.string().min(1, "Isi kata sandi saat ini.").max(200),
    sandiBaru: z
      .string()
      .min(KEBIJAKAN.sandiMinimal, `Kata sandi baru minimal ${KEBIJAKAN.sandiMinimal} karakter.`)
      .max(200, "Kata sandi baru terlalu panjang."),
    konfirmasi: z.string(),
  })
  .refine((v) => v.sandiBaru === v.konfirmasi, { path: ["konfirmasi"], message: "Konfirmasi tidak sama dengan kata sandi baru." })
  .refine((v) => v.sandiBaru !== v.sandiLama, { path: ["sandiBaru"], message: "Kata sandi baru harus berbeda dari yang lama." });
export type InputGantiSandi = z.infer<typeof skemaGantiSandi>;

export { galatPerKolom, type StatusForm } from "@/core/lib/form";

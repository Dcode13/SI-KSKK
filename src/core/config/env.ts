import "server-only";
import { z } from "zod";

// Variabel lingkungan divalidasi sekali saat pertama dipakai. Dibaca malas
// (bukan saat impor) supaya `next build` tidak butuh DATABASE_URL.
const skema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z
    .string({ error: "DATABASE_URL belum diatur di .env.local" })
    .regex(/^postgres(ql)?:\/\//, "DATABASE_URL harus berupa URL postgresql://"),
  // Folder berkas unggahan. Di produksi wajib di luar folder aplikasi (docs/ARSITEKTUR.md).
  FILE_STORAGE_DIR: z.string().optional().transform((s) => s?.trim() || undefined),
}).refine((v) => v.NODE_ENV !== "production" || v.FILE_STORAGE_DIR, {
  // Tanpa ini bukti OPD tersimpan di dalam folder aplikasi dan hilang saat aplikasi diperbarui.
  path: ["FILE_STORAGE_DIR"],
  message: "FILE_STORAGE_DIR wajib diatur di produksi, ke folder di luar folder aplikasi",
});

export type Env = z.infer<typeof skema>;

let cache: Env | undefined;

export function env(): Env {
  if (!cache) {
    const hasil = skema.safeParse(process.env);
    if (!hasil.success) {
      throw new Error("Konfigurasi tidak valid: " + hasil.error.issues.map((i) => i.message).join("; "));
    }
    cache = hasil.data;
  }
  return cache;
}

export const modeProduksi = () => process.env.NODE_ENV === "production";

/**
 * Masuk cepat (tanpa kata sandi, keputusan 0013): selalu aktif di luar produksi. Di produksi hanya
 * bila MASUK_CEPAT=aktif, untuk demo. Dibaca saat dipanggil, jadi satu hasil build bisa dinyalakan
 * atau dimatikan lewat env lalu server dimulai ulang.
 */
export const masukCepatAktif = () => !modeProduksi() || process.env.MASUK_CEPAT === "aktif";

import { z } from "zod";

/** Peran perangkat daerah: akunnya wajib terikat ke satu OPD. */
export const PERAN_DINAS = ["operator", "kepala_opd"] as const;
export const SEMUA_PERAN = ["operator", "kepala_opd", "sekretariat", "koordinator", "sekretaris", "ketua", "pengarah", "admin"] as const;

const nip = z
  .string()
  .transform((s) => s.replace(/\s/g, ""))
  .refine((s) => s === "" || /^[0-9]{18}$/.test(s), "NIP harus 18 angka, atau kosongkan.")
  .transform((s) => s || null);
const nama = z.string().trim().min(3, "Isi nama lengkap (minimal 3 huruf).").max(120, "Nama terlalu panjang.");
const jabatan = z.string().trim().max(120, "Jabatan terlalu panjang.").transform((s) => s || null);
export const skemaUsername = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,40}$/, "Username 3–40 karakter: huruf kecil, angka, titik, garis bawah, atau strip, tanpa spasi.")
  // Pengenal 18 angka dibaca sebagai NIP saat masuk.
  .refine((s) => !/^[0-9]{18}$/.test(s), "Username tidak boleh berupa NIP.");

export const skemaAkunBaru = z
  .object({
    /** Wajib untuk peran dinas; untuk koordinator berarti ia juga Kepala OPD itu. */
    opdId: z.union([z.literal("").transform(() => null), z.uuid("Pilih perangkat daerah.")]),
    peran: z.enum(SEMUA_PERAN, "Pilih peran."),
    dimensi: z.array(z.coerce.number().int().min(1).max(9)).default([]),
    nama,
    username: skemaUsername,
    nip,
    jabatan,
  })
  .superRefine((v, c) => {
    if ((PERAN_DINAS as readonly string[]).includes(v.peran) && !v.opdId) c.addIssue({ code: "custom", path: ["opdId"], message: "Pilih perangkat daerah." });
    if (v.peran === "koordinator" && v.dimensi.length === 0) c.addIssue({ code: "custom", path: ["dimensi"], message: "Pilih minimal satu dimensi." });
  });
export type InputAkunBaru = z.infer<typeof skemaAkunBaru>;

export const skemaUbahAkun = z.object({ id: z.uuid(), nama, nip, jabatan });
export type InputUbahAkun = z.infer<typeof skemaUbahAkun>;

export const skemaIdAkun = z.uuid();

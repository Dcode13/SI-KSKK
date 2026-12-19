import type { z } from "zod";

/** Status formulir untuk useActionState, dipakai semua modul. */
export type StatusForm = {
  pesan?: string;
  galat?: Partial<Record<string, string>>;
  berhasil?: boolean;
  nilai?: Record<string, string>;
} | undefined;

/** Pesan galat Zod pertama per kolom. */
export function galatPerKolom(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) {
    const k = String(i.path[0] ?? "_");
    out[k] ??= i.message;
  }
  return out;
}

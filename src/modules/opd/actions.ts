"use server";

import { revalidatePath } from "next/cache";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import { galatPerKolom, type StatusForm } from "@/core/lib/form";
import { skemaId, skemaOpd } from "./schema";
import * as layanan from "./service";

export type StatusTambah = (NonNullable<StatusForm> & { rincian?: string[] }) | undefined;
const teks = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function tambahOpdAction(_: StatusTambah, f: FormData): Promise<StatusTambah> {
  const u = await requireRole(layanan.PERAN_KELOLA_OPD);
  const r = await layanan.tambahOpd(u, teks(f, "daftar").slice(0, 60_000), await infoKlien());
  revalidatePath("/opd");
  return r.ok ? { berhasil: true, pesan: r.pesan } : { pesan: r.pesan, rincian: r.rincian };
}

export async function ubahOpdAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KELOLA_OPD);
  const v = skemaOpd.safeParse({ id: teks(f, "id"), nama: teks(f, "nama"), singkatan: teks(f, "singkatan"), kode: teks(f, "kode") });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.ubahOpd(u, v.data, await infoKlien());
  revalidatePath("/opd");
  return r.ok ? { berhasil: true, pesan: r.pesan } : r.kolom ? { galat: { [r.kolom]: r.pesan } } : { pesan: r.pesan };
}

/** Kolom `ke`: "aktif", "nonaktif", atau "hapus". */
export async function statusOpdAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KELOLA_OPD);
  const id = skemaId.safeParse(f.get("id"));
  const ke = f.get("ke");
  if (!id.success || (ke !== "aktif" && ke !== "nonaktif" && ke !== "hapus")) return { pesan: "Data tidak dikenal." };
  const klien = await infoKlien();
  const r = ke === "hapus" ? await layanan.hapusOpd(u, id.data, klien) : await layanan.aturAktifOpd(u, id.data, ke === "aktif", klien);
  revalidatePath("/opd");
  return { berhasil: r.ok, pesan: r.pesan };
}

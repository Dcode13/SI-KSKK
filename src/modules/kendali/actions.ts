"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import { galatPerKolom, type StatusForm } from "@/core/lib/form";
import { skemaDilihat, skemaKirim, skemaTindak } from "./schema";
import type { Unggahan } from "./lampiran";
import * as layanan from "./service";

const teks = (f: FormData, k: string) => String(f.get(k) ?? "");
const gagal = (r: { pesan: string; kolom?: string }): StatusForm => (r.kolom ? { galat: { [r.kolom]: r.pesan } } : { pesan: r.pesan });
async function berkasDari(f: FormData): Promise<Unggahan | null> {
  const b = f.get("berkas");
  return b instanceof File && b.size > 0 ? { nama: b.name, isi: new Uint8Array(await b.arrayBuffer()) } : null;
}

export async function kirimRekomendasiAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(["koordinator"]);
  const v = skemaKirim.safeParse({ dimensiNo: teks(f, "dimensiNo"), isu: teks(f, "isu"), usulan: teks(f, "usulan"), urgensi: teks(f, "urgensi"), masalahId: teks(f, "masalahId") });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.kirimRekomendasi(u, v.data, await berkasDari(f), await infoKlien());
  if (!r.ok) return gagal(r);
  revalidatePath("/", "layout");
  redirect(`/rekomendasi?buka=${r.id}` as Route);
}

export async function tindakRekomendasiAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_REKOMENDASI);
  const v = skemaTindak.safeParse({ id: teks(f, "id"), versi: teks(f, "versi"), aksi: teks(f, "aksi"), catatan: teks(f, "catatan") });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.tindakRekomendasi(u, v.data, await berkasDari(f), await infoKlien());
  revalidatePath("/", "layout");
  return r.ok ? { berhasil: true, pesan: r.pesan } : gagal(r);
}

/** Dipanggil saat rekomendasi tampil di layar pengirim atau Sekda. */
export async function tandaiDilihatAction(id: string, versi: number): Promise<void> {
  const u = await requireRole(layanan.PERAN_REKOMENDASI);
  const v = skemaDilihat.safeParse({ id, versi });
  if (!v.success) return;
  await layanan.tandaiDilihat(u, v.data.id, v.data.versi);
  revalidatePath("/", "layout");
}

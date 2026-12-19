"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import { galatPerKolom, type StatusForm } from "@/core/lib/form";
import * as layanan from "./arahan-service";
import type { Unggahan } from "./lampiran";
import { skemaArahan, skemaTindakArahan } from "./schema";

const teks = (f: FormData, k: string) => String(f.get(k) ?? "");
const gagal = (r: { pesan: string; kolom?: string }): StatusForm => (r.kolom ? { galat: { [r.kolom]: r.pesan } } : { pesan: r.pesan });
async function berkasDari(f: FormData): Promise<Unggahan | null> {
  const b = f.get("berkas");
  return b instanceof File && b.size > 0 ? { nama: b.name, isi: new Uint8Array(await b.arrayBuffer()) } : null;
}

export async function buatArahanAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(["ketua"]);
  const v = skemaArahan.safeParse({ judul: teks(f, "judul"), isi: teks(f, "isi"), penerima: f.getAll("penerima"), tenggat: teks(f, "tenggat"), rekomendasiId: teks(f, "rekomendasiId") });
  if (!v.success) return { galat: galatPerKolom(v.error), pesan: "Periksa lagi isian yang ditandai merah." };
  const r = await layanan.buatArahan(u, v.data, await berkasDari(f), await infoKlien());
  if (!r.ok) return gagal(r);
  revalidatePath("/", "layout");
  redirect("/arahan" as Route);
}

export async function tindakArahanAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_ARAHAN);
  const v = skemaTindakArahan.safeParse({ id: teks(f, "id"), versi: teks(f, "versi"), aksi: teks(f, "aksi"), catatan: teks(f, "catatan"), tenggat: teks(f, "tenggat") });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.tindakArahan(u, v.data, await berkasDari(f), await infoKlien());
  revalidatePath("/", "layout");
  return r.ok ? { berhasil: true, pesan: r.pesan } : gagal(r);
}

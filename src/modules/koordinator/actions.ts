"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import { galatPerKolom, type StatusForm } from "@/core/lib/form";
import { PERAN_BACA_CATATAN, tandaiDibaca } from "./catatan";
import { skemaDibaca, skemaMasalah, skemaRekomendasi, skemaStatusMasalah } from "./schema";
import * as layanan from "./service";

const teks = (f: FormData, k: string) => String(f.get(k) ?? "");
const gagal = (r: { pesan: string; kolom?: string }): StatusForm => (r.kolom ? { galat: { [r.kolom]: r.pesan } } : { pesan: r.pesan });

export async function catatRekomendasiAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KOORDINATOR);
  const v = skemaRekomendasi.safeParse({ opdId: teks(f, "opdId"), kunci: teks(f, "kunci"), isi: teks(f, "isi") });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.catatRekomendasi(u, v.data, await infoKlien());
  if (!r.ok) return gagal(r);
  revalidatePath("/pantauan");
  return { berhasil: true, pesan: r.pesan };
}

export async function simpanMasalahAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KOORDINATOR);
  const v = skemaMasalah.safeParse({
    id: teks(f, "id"), dimensiNo: teks(f, "dimensiNo"), judul: teks(f, "judul"), opdIds: f.getAll("opdIds"), penyebab: teks(f, "penyebab"), tindakLanjut: teks(f, "tindakLanjut"),
    penanggungJawab: teks(f, "penanggungJawab"), tenggat: teks(f, "tenggat"), lintasSektor: f.get("lintasSektor") === "ya", asal: teks(f, "asal"),
  });
  if (!v.success) return { galat: galatPerKolom(v.error), pesan: "Periksa lagi isian yang ditandai merah." };
  const r = await layanan.simpanMasalah(u, v.data, await infoKlien());
  if (!r.ok) return gagal(r);
  revalidatePath("/masalah");
  // Masalah baru: langsung buka rinciannya supaya bisa mulai ditangani.
  if (!v.data.id) redirect(`/masalah?dimensi=${v.data.dimensiNo}&buka=${r.id}` as Route);
  return { berhasil: true, pesan: r.pesan };
}

export async function ubahStatusMasalahAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KOORDINATOR);
  const v = skemaStatusMasalah.safeParse({ id: teks(f, "id"), ke: teks(f, "ke"), catatan: teks(f, "catatan") });
  if (!v.success) return { pesan: "Data tidak dikenal." };
  const r = await layanan.ubahStatusMasalah(u, v.data, await infoKlien());
  if (!r.ok) return gagal(r);
  revalidatePath("/masalah");
  return { berhasil: true, pesan: r.pesan };
}

/** Dipanggil komponen TandaiDibaca saat catatan tampil di layar. */
export async function tandaiDibacaAction(json: string): Promise<void> {
  const u = await requireRole(PERAN_BACA_CATATAN);
  let isi: unknown;
  try {
    isi = JSON.parse(String(json));
  } catch {
    return;
  }
  const v = skemaDibaca.safeParse(isi);
  if (!v.success) return;
  await tandaiDibaca(u, v.data);
  // Angka di menu ada di layout, jadi layout ikut dimuat ulang.
  revalidatePath("/", "layout");
}

"use server";

import { revalidatePath } from "next/cache";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import type { StatusForm } from "@/core/lib/form";
import type { GalatTemplat } from "./templat";
import { skemaKegiatan, skemaPutusan, skemaRincian } from "./schema";
import * as layanan from "./service";

function segarkan() {
  revalidatePath("/rencana-aksi");
  revalidatePath("/dokumen");
  revalidatePath("/rencana-opd");
  revalidatePath("/pemeriksaan", "layout");
}

function hasil(r: layanan.Hasil): StatusForm {
  if (!r.ok) return { pesan: r.pesan };
  segarkan();
  return { berhasil: true, pesan: r.pesan };
}

const s = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function simpanKegiatanAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_OPD);
  const v = skemaKegiatan.safeParse({
    id: s(f, "id"), opdId: s(f, "opdId"), dimensiNo: s(f, "dimensiNo"), kode: s(f, "kode"), langkah: s(f, "langkah"),
    variabel: s(f, "variabel"), sumberBukti: s(f, "sumberBukti"), batas: s(f, "batas"), targetKetepatan: s(f, "targetKetepatan"),
  });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  return hasil(await layanan.simpanKegiatan(u, v.data, await infoKlien()));
}

export async function ajukanKegiatanAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_OPD);
  return hasil(await layanan.ajukanKegiatan(u, s(f, "opdId"), s(f, "id"), await infoKlien()));
}

export async function hapusKegiatanAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_OPD);
  return hasil(await layanan.hapusKegiatan(u, s(f, "opdId"), s(f, "id"), await infoKlien()));
}

export async function putuskanKegiatanAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_SEKRETARIAT);
  const v = skemaPutusan.safeParse({ id: s(f, "id"), keputusan: s(f, "keputusan"), catatan: s(f, "catatan") });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  return hasil(await layanan.putuskanKegiatan(u, v.data, await infoKlien()));
}

export async function tambahRincianAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_OPD);
  const v = skemaRincian.safeParse({
    opdId: s(f, "opdId"), langkahId: s(f, "langkahId"), kode: s(f, "kode"), uraian: s(f, "uraian"), variabel: s(f, "variabel"),
    sumberBukti: s(f, "sumberBukti"), target: s(f, "target"), tanggal: s(f, "tanggal"),
  });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  return hasil(await layanan.tambahRincian(u, v.data, await infoKlien()));
}

export async function hapusRincianAction(_: StatusForm, f: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_OPD);
  return hasil(await layanan.hapusRincian(u, s(f, "opdId"), s(f, "id"), await infoKlien()));
}

export type StatusImpor = (StatusForm & { kesalahan?: GalatTemplat[] }) | undefined;

const UKURAN_MAKS_TEMPLAT = 10 * 1024 * 1024;

export async function imporTemplatAction(_: StatusImpor, f: FormData): Promise<StatusImpor> {
  const u = await requireRole(layanan.PERAN_OPD);
  const berkas = f.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) return { pesan: "Pilih berkas templat (.xlsx)." };
  if (berkas.size > UKURAN_MAKS_TEMPLAT) return { pesan: "Ukuran berkas maksimal 10 MB." };
  if (!/\.xlsx$/i.test(berkas.name)) return { pesan: "Berkas harus berformat Excel .xlsx." };
  const r = await layanan.imporTemplat(u, s(f, "opdId"), new Uint8Array(await berkas.arrayBuffer()), await infoKlien());
  if (!r.ok) return { pesan: r.pesan, kesalahan: r.galat };
  segarkan();
  return { berhasil: true, pesan: r.pesan };
}

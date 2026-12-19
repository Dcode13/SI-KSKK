"use server";

import { revalidatePath } from "next/cache";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import type { StatusForm } from "@/core/lib/form";
import { periksaIsian, PERAN_PENETAP, tetapkanIsian } from "./pemeriksaan";
import { skemaIsian, skemaKunciRealisasi, skemaPenetapan, skemaPeriksa, skemaSlot } from "./schema";
import * as layanan from "./service";

const PERAN_OPD = ["operator", "kepala_opd"] as const;

const kunciDari = (f: FormData) => ({ opdId: f.get("opdId"), langkahId: f.get("langkahId"), kejadian: f.get("kejadian") });

function hasil(r: layanan.Hasil): StatusForm {
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/rencana-aksi");
  revalidatePath("/dokumen");
  return { berhasil: true, pesan: r.pesan };
}

export async function simpanIsianAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_OPD);
  const v = skemaIsian.safeParse({
    ...kunciDari(form),
    tglRealisasi: String(form.get("tglRealisasi") ?? ""),
    tautan: String(form.get("tautan") ?? ""),
    keterangan: String(form.get("keterangan") ?? ""),
    ajukan: form.get("intent") === "ajukan",
  });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  return hasil(await layanan.simpanIsian(u, v.data, await infoKlien()));
}

export async function unggahBuktiAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_OPD);
  const v = skemaSlot.safeParse({ ...kunciDari(form), slot: form.get("slot") });
  const f = form.get("berkas");
  if (!v.success || !(f instanceof File)) return { pesan: "Data unggahan tidak sah." };
  if (f.size === 0) return { pesan: "Pilih berkas dulu." };
  const isi = new Uint8Array(await f.arrayBuffer());
  return hasil(await layanan.unggahBukti(u, v.data, { nama: f.name, isi }, await infoKlien()));
}

export async function hapusBuktiAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_OPD);
  const v = skemaSlot.safeParse({ ...kunciDari(form), slot: form.get("slot") });
  if (!v.success) return { pesan: "Data tidak sah." };
  return hasil(await layanan.hapusBukti(u, v.data, await infoKlien()));
}

export async function tarikPengajuanAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_OPD);
  const v = skemaKunciRealisasi.safeParse(kunciDari(form));
  if (!v.success) return { pesan: "Data tidak sah." };
  return hasil(await layanan.tarikPengajuan(u, v.data, await infoKlien()));
}

/** Keputusan Sekretariat: teruskan ke Sekretaris atau kembalikan ke OPD (ST-05, ST-06). */
export async function periksaAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole("sekretariat");
  const v = skemaPeriksa.safeParse({
    keputusan: form.get("keputusan"),
    realisasiId: form.get("realisasiId"),
    ketepatan: form.get("ketepatan") ?? undefined,
    catatan: String(form.get("catatan") ?? ""),
  });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  const r = await periksaIsian(u, v.data, await infoKlien());
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/pemeriksaan", "layout");
  revalidatePath("/rencana-aksi");
  return { berhasil: true, pesan: r.pesan };
}

/** Keputusan Sekretaris: tetapkan nilai akhir atau kembalikan ke Sekretariat (ST-07, ST-08). */
export async function tetapkanAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_PENETAP);
  const v = skemaPenetapan.safeParse({
    keputusan: form.get("keputusan"),
    realisasiId: form.get("realisasiId"),
    ketepatan: form.get("ketepatan") ?? undefined,
    catatan: String(form.get("catatan") ?? ""),
  });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  const r = await tetapkanIsian(u, v.data, await infoKlien());
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/pemeriksaan", "layout");
  revalidatePath("/rencana-aksi");
  revalidatePath("/dokumen");
  return { berhasil: true, pesan: r.pesan };
}

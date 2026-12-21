"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import { galatPerKolom, type StatusForm } from "@/core/lib/form";
import { PERAN_KELOLA_MASTER } from "./permissions";
import { skemaId, skemaImporKatalog, skemaPelaksana, skemaPeristiwa, skemaTahun } from "./schema";
import * as layanan from "./service";

export async function imporKatalogAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_KELOLA_MASTER);
  const nilai = { nama: String(form.get("nama") ?? ""), dasarHukum: String(form.get("dasarHukum") ?? "") };
  const v = skemaImporKatalog.safeParse({ nama: form.get("nama"), dasarHukum: form.get("dasarHukum") ?? undefined, berkas: form.get("berkas") });
  if (!v.success) return { galat: galatPerKolom(v.error), nilai };

  const data = new Uint8Array(await v.data.berkas.arrayBuffer());
  const hasil = await layanan.imporKatalog(u, { nama: v.data.nama, dasarHukum: v.data.dasarHukum, berkasNama: v.data.berkas.name, data }, await infoKlien());
  if (!hasil.ok) {
    const rinci = hasil.peringatan?.map((p) => p.pesan).join(" ");
    return { pesan: rinci ? `${hasil.pesan} ${rinci}` : hasil.pesan, nilai };
  }
  revalidatePath("/master/katalog");
  redirect(`/master/katalog/${hasil.versiId}` as Route);
}

type Pengguna = Awaited<ReturnType<typeof requireRole>>;

/** Aksi satu tombol: cek peran, jalankan layanan, kembalikan pesan untuk ditampilkan. */
async function jalankan(f: (u: Pengguna) => Promise<{ ok: true } | { ok: false; pesan: string }>, pesanBerhasil: string): Promise<StatusForm> {
  const u = await requireRole(PERAN_KELOLA_MASTER);
  const r = await f(u);
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/master", "layout");
  return { berhasil: true, pesan: pesanBerhasil };
}

export async function tetapkanKatalogAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const id = skemaId.safeParse(form.get("id"));
  if (!id.success) return { pesan: "Data tidak dikenal." };
  return jalankan(async (u) => layanan.tetapkanKatalog(u, id.data, await infoKlien()), "Katalog ditetapkan berlaku.");
}

export async function hapusKatalogAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_KELOLA_MASTER);
  const id = skemaId.safeParse(form.get("id"));
  if (!id.success) return { pesan: "Data tidak dikenal." };
  const r = await layanan.hapusKatalogDraf(u, id.data, await infoKlien());
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/master", "layout");
  redirect("/master/katalog");
}

export async function buatPeriodeAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const t = skemaTahun.safeParse(form.get("tahun"));
  if (!t.success) return { galat: { tahun: t.error.issues[0]?.message ?? "Tahun tidak sah." }, nilai: { tahun: String(form.get("tahun") ?? "") } };
  return jalankan(async (u) => layanan.buatPeriode(u, t.data, await infoKlien()), `Periode ${t.data} dibuat.`);
}

export async function mulaiPeriodeAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const t = skemaTahun.safeParse(form.get("tahun"));
  if (!t.success) return { pesan: "Tahun tidak sah." };
  return jalankan(async (u) => layanan.mulaiPeriode(u, t.data, await infoKlien()), `Periode ${t.data} dimulai.`);
}

export async function tutupPeriodeAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const t = skemaTahun.safeParse(form.get("tahun"));
  if (!t.success) return { pesan: "Tahun tidak sah." };
  return jalankan(async (u) => layanan.tutupPeriode(u, t.data, await infoKlien()), `Periode ${t.data} ditutup.`);
}

export async function ubahTahunPeriodeAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const lama = skemaTahun.safeParse(form.get("tahun"));
  if (!lama.success) return { pesan: "Data tidak dikenal." };
  const nilai = { tahunBaru: String(form.get("tahunBaru") ?? "") };
  const baru = skemaTahun.safeParse(form.get("tahunBaru"));
  if (!baru.success) return { galat: { tahunBaru: baru.error.issues[0]?.message ?? "Tahun tidak sah." }, nilai };
  const r = await jalankan(async (u) => layanan.ubahTahunPeriode(u, lama.data, baru.data, await infoKlien()), `Periode ${lama.data} dipindah ke ${baru.data}.`);
  return r?.berhasil ? r : { ...r, nilai };
}

export async function aturPelaksanaAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(PERAN_KELOLA_MASTER);
  let baris: unknown;
  try {
    baris = JSON.parse(String(form.get("baris") ?? "[]"));
  } catch {
    return { pesan: "Data formulir rusak. Muat ulang halaman." };
  }
  const v = skemaPelaksana.safeParse({ versiId: form.get("versiId"), dimensiNo: form.get("dimensiNo"), baris });
  if (!v.success) return { pesan: "Data formulir tidak sah. Muat ulang halaman." };
  const r = await layanan.aturPelaksana(u, v.data, await infoKlien());
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/master/katalog", "layout");
  revalidatePath("/rencana-aksi");
  return { berhasil: true, pesan: r.diubah ? `${r.diubah} langkah diperbarui.` : "Tidak ada perubahan." };
}

export async function catatPeristiwaAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const v = skemaPeristiwa.safeParse({ kunci: form.get("kunci"), tanggal: form.get("tanggal"), catatan: String(form.get("catatan") ?? "") });
  if (!v.success) return { pesan: v.error.issues[0]?.message ?? "Isian tidak sah." };
  const r = await jalankan(async (u) => layanan.catatPeristiwa(u, v.data, await infoKlien()), "Tanggal peristiwa dicatat.");
  if (r?.berhasil) revalidatePath("/rencana-aksi");
  return r;
}

export async function hapusPeristiwaAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const id = skemaId.safeParse(form.get("id"));
  if (!id.success) return { pesan: "Data tidak dikenal." };
  const r = await jalankan(async (u) => layanan.hapusPeristiwa(u, id.data, await infoKlien()), "Tanggal peristiwa dihapus.");
  if (r?.berhasil) revalidatePath("/rencana-aksi");
  return r;
}

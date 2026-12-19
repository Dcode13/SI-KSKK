"use server";

import { revalidatePath } from "next/cache";
import { infoKlien, requireRole } from "@/core/auth/saat-ini";
import { galatPerKolom, type StatusForm } from "@/core/lib/form";
import { skemaAkunBaru, skemaIdAkun, skemaUbahAkun } from "./schema";
import * as layanan from "./service";

/** Status formulir yang, bila berhasil, membawa kata sandi sementara untuk ditampilkan sekali. */
export type StatusSandi = (NonNullable<StatusForm> & { akun?: AkunSandi }) | undefined;
export type AkunSandi = { username: string; email: string | null; nama: string; sandi: string };

const kolom = (f: FormData, nama: string[]) => Object.fromEntries(nama.map((k) => [k, String(f.get(k) ?? "")]));

export async function buatAkunAction(_: StatusSandi, form: FormData): Promise<StatusSandi> {
  const u = await requireRole(layanan.PERAN_KELOLA_AKUN);
  const v = skemaAkunBaru.safeParse({ ...kolom(form, ["opdId", "peran", "nama", "username", "nip", "email", "jabatan"]), dimensi: form.getAll("dimensi") });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.buatAkun(u, v.data, await infoKlien());
  if (!r.ok) return r.kolom ? { galat: { [r.kolom]: r.pesan } } : { pesan: r.pesan };
  revalidatePath("/pengguna");
  return { berhasil: true, akun: { username: r.username, email: r.email, nama: r.nama, sandi: r.sandi } };
}

export async function ubahAkunAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KELOLA_AKUN);
  const v = skemaUbahAkun.safeParse(kolom(form, ["id", "nama", "nip", "email", "jabatan"]));
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const r = await layanan.ubahAkun(u, v.data, await infoKlien());
  if (!r.ok) return r.kolom ? { galat: { [r.kolom]: r.pesan } } : { pesan: r.pesan };
  revalidatePath("/pengguna");
  return { berhasil: true, pesan: r.pesan };
}

/** Kolom `ke`: "tangguh" atau "aktif". */
export async function aturAktifAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireRole(layanan.PERAN_KELOLA_AKUN);
  const id = skemaIdAkun.safeParse(form.get("id"));
  const ke = form.get("ke");
  if (!id.success || (ke !== "aktif" && ke !== "tangguh")) return { pesan: "Data tidak dikenal." };
  const r = await layanan.aturAktif(u, id.data, ke === "aktif", await infoKlien());
  revalidatePath("/pengguna");
  return { berhasil: r.ok, pesan: r.pesan };
}

export async function resetSandiAction(_: StatusSandi, form: FormData): Promise<StatusSandi> {
  const u = await requireRole(layanan.PERAN_KELOLA_AKUN);
  const id = skemaIdAkun.safeParse(form.get("id"));
  if (!id.success) return { pesan: "Data tidak dikenal." };
  const r = await layanan.resetSandi(u, id.data, await infoKlien());
  if (!r.ok) return { pesan: r.pesan };
  revalidatePath("/pengguna");
  return { berhasil: true, akun: { username: r.username, email: r.email, nama: r.nama, sandi: r.sandi } };
}

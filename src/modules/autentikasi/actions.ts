"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  hapusCookieSesi,
  infoKlien,
  pasangCookieSesi,
  penggunaSaatIni,
  requireUser,
} from "@/core/auth/saat-ini";
import { masukCepatAktif } from "@/core/config/env";
import { galatPerKolom, skemaGantiSandi, skemaMasuk, type StatusForm } from "./schema";
import * as layanan from "./service";

export async function masukAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const nilai = { pengenal: String(form.get("pengenal") ?? "") };
  const v = skemaMasuk.safeParse({ pengenal: form.get("pengenal"), sandi: form.get("sandi") });
  if (!v.success) return { galat: galatPerKolom(v.error), nilai };

  const hasil = await layanan.masuk(v.data, await infoKlien());
  if (!hasil.ok) return { pesan: hasil.pesan, nilai };

  await pasangCookieSesi(hasil.token);
  redirect(hasil.wajibGantiSandi ? "/akun/ganti-sandi" : "/beranda");
}

export async function masukCepatAction(form: FormData): Promise<void> {
  if (!masukCepatAktif()) throw new Error("Masuk cepat tidak aktif di server ini.");
  const hasil = await layanan.masukCepat(String(form.get("username") ?? ""), await infoKlien());
  if (!hasil.ok) throw new Error(hasil.pesan);
  await pasangCookieSesi(hasil.token);
  redirect(hasil.wajibGantiSandi ? "/akun/ganti-sandi" : "/beranda");
}

export async function keluarAction(): Promise<void> {
  const u = await penggunaSaatIni();
  if (u) await layanan.keluar(u, await infoKlien());
  await hapusCookieSesi();
  redirect("/masuk");
}

export async function gantiPeranAction(form: FormData): Promise<void> {
  const u = await requireUser();
  await layanan.gantiPeran(u, String(form.get("peran") ?? ""), await infoKlien());
  // Menu samping ada di layout, yang tidak dimuat ulang oleh redirect ke halaman yang sama.
  revalidatePath("/", "layout");
  redirect("/beranda");
}

export async function gantiSandiAction(_: StatusForm, form: FormData): Promise<StatusForm> {
  const u = await requireUser({ bolehWajibGanti: true });
  const v = skemaGantiSandi.safeParse({
    sandiLama: form.get("sandiLama"),
    sandiBaru: form.get("sandiBaru"),
    konfirmasi: form.get("konfirmasi"),
  });
  if (!v.success) return { galat: galatPerKolom(v.error) };
  const hasil = await layanan.gantiSandi(u, v.data, await infoKlien());
  if (!hasil.ok) return { galat: { [hasil.kolom]: hasil.pesan } };
  return { berhasil: true, pesan: "Kata sandi berhasil diganti. Sesi di perangkat lain sudah dikeluarkan." };
}

import "server-only";
import { cookies, headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { namaCookieSesi, opsiCookieSesi } from "./cookie";
import { punyaPeran, type KodePeran, type PenggunaSesi, type SyaratCakupan } from "./peran";
import { ambilPenggunaDariToken, type InfoKlien } from "./sesi";
import { bentukTokenSah } from "./token";

/** Pengguna yang sedang masuk (sekali per permintaan berkat cache), atau null. */
export const penggunaSaatIni = cache(async (): Promise<PenggunaSesi | null> => {
  const token = (await cookies()).get(namaCookieSesi())?.value;
  if (!bentukTokenSah(token)) return null;
  return ambilPenggunaDariToken(token);
});

import { AksesDitolak } from "./galat";

export { AksesDitolak };

/**
 * Wajib dipanggil di setiap halaman, Server Action, dan Route Handler yang
 * butuh login. Belum masuk → /masuk. Wajib ganti sandi → /akun/ganti-sandi.
 */
export async function requireUser(opsi: { bolehWajibGanti?: boolean } = {}): Promise<PenggunaSesi> {
  const u = await penggunaSaatIni();
  if (!u) redirect("/masuk");
  if (u.wajibGantiSandi && !opsi.bolehWajibGanti) redirect("/akun/ganti-sandi");
  return u;
}

/**
 * Seperti requireUser, ditambah peran AKTIF harus `peran` (salah satu bila
 * berupa daftar) dan, bila diberikan, cakupan OPD/dimensi harus cocok.
 * Peran salah → forbidden(): halaman 403 (app/forbidden.tsx), juga di Server Action.
 */
export async function requireRole(
  peran: KodePeran | readonly KodePeran[],
  syarat: SyaratCakupan = {},
): Promise<PenggunaSesi> {
  const u = await requireUser();
  const daftar: readonly KodePeran[] = typeof peran === "string" ? [peran] : peran;
  if (!daftar.includes(u.peranAktif) || !punyaPeran(u.semuaPeran, u.peranAktif, syarat)) {
    forbidden();
  }
  return u;
}

export async function infoKlien(): Promise<InfoKlien> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  return { ip, userAgent: h.get("user-agent") };
}

export async function pasangCookieSesi(token: string): Promise<void> {
  (await cookies()).set(namaCookieSesi(), token, opsiCookieSesi());
}

export async function hapusCookieSesi(): Promise<void> {
  (await cookies()).delete(namaCookieSesi());
}

export async function tokenCookieSaatIni(): Promise<string | null> {
  const t = (await cookies()).get(namaCookieSesi())?.value;
  return bentukTokenSah(t) ? t : null;
}

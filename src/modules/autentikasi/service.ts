import "server-only";
import { catatAudit } from "@/core/audit";
import { KEBIJAKAN } from "@/core/auth/kebijakan";
import { adalahPeran, peranAwal, type KodePeran, type PenggunaSesi } from "@/core/auth/peran";
import { cocokSandi, hashSandi, verifikasiTiruan } from "@/core/auth/sandi";
import { ambilCakupanPeran, buatSesi, cabutSemuaSesi, cabutSesi, gantiPeranAktif, type InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import * as repo from "./repository";
import type { InputGantiSandi, InputMasuk } from "./schema";

export const PESAN = {
  gagal: `Email/NIP/username atau kata sandi salah. Setelah ${KEBIJAKAN.maksGagalAkun} kali salah, akun dikunci ${KEBIJAKAN.kunciMenit} menit.`,
  ipDiblokir: `Terlalu banyak percobaan masuk dari perangkat ini. Coba lagi dalam ${KEBIJAKAN.jendelaIpMenit} menit.`,
  tanpaPeran: "Akun Anda belum memiliki peran. Hubungi Admin SI KSKK.",
  sandiLamaSalah: "Kata sandi saat ini salah.",
  sandiSamaPengenal: "Kata sandi baru tidak boleh sama dengan email, NIP, atau username.",
} as const;

export type HasilMasuk =
  | { ok: true; token: string; wajibGantiSandi: boolean }
  | { ok: false; pesan: string };

/**
 * Alur masuk (docs/ARSITEKTUR.md 3.4). Pesan gagal selalu sama untuk akun
 * tidak ada, sandi salah, akun nonaktif, atau akun terkunci, supaya tidak
 * membocorkan akun mana yang ada.
 */
export async function masuk(input: InputMasuk, klien: InfoKlien): Promise<HasilMasuk> {
  const d = db();

  if (klien.ip && (await repo.jumlahGagalDariIp(d, klien.ip)) >= KEBIJAKAN.maksGagalIp) {
    await repo.catatPercobaan(d, { pengenal: input.pengenal, ip: klien.ip, berhasil: false });
    return { ok: false, pesan: PESAN.ipDiblokir };
  }

  const akun = await repo.cariUntukMasuk(d, input.pengenal);
  if (!akun) {
    await verifikasiTiruan(input.sandi);
    await repo.catatPercobaan(d, { pengenal: input.pengenal, ip: klien.ip, berhasil: false });
    return { ok: false, pesan: PESAN.gagal };
  }

  const cocok = await cocokSandi(akun.hash_sandi, input.sandi);
  const terkunci = akun.terkunci_sampai !== null && akun.terkunci_sampai.getTime() > Date.now();

  if (!cocok || !akun.aktif || terkunci) {
    await d.transaction().execute(async (tx) => {
      await repo.catatPercobaan(tx, { pengenal: input.pengenal, ip: klien.ip, berhasil: false });
      // Selama terkunci, hitungan tidak bertambah (kunci tidak diperpanjang).
      if (!cocok && akun.aktif && !terkunci) {
        const r = await repo.tambahGagal(tx, akun.id);
        if (r?.terkunci_sampai) {
          await catatAudit(tx, { penggunaId: akun.id, aksi: "autentikasi.kunci", entitas: "pengguna", entitasId: akun.id, ip: klien.ip });
        }
      }
    });
    return { ok: false, pesan: PESAN.gagal };
  }

  const cakupan = await ambilCakupanPeran(d, akun.id);
  const peran = peranAwal(cakupan);
  if (!peran) {
    await repo.catatPercobaan(d, { pengenal: input.pengenal, ip: klien.ip, berhasil: false });
    return { ok: false, pesan: PESAN.tanpaPeran };
  }

  const { token } = await d.transaction().execute(async (tx) => {
    const s = await buatSesi(tx, { penggunaId: akun.id, peranAktif: peran, ...klien });
    await repo.resetGagal(tx, akun.id);
    await repo.catatPercobaan(tx, { pengenal: input.pengenal, ip: klien.ip, berhasil: true });
    await catatAudit(tx, { penggunaId: akun.id, peran, aksi: "autentikasi.masuk", entitas: "sesi", entitasId: s.sesiId, ip: klien.ip });
    return s;
  });
  return { ok: true, token, wajibGantiSandi: akun.wajib_ganti_sandi };
}

/** Hanya pengembangan: masuk tanpa kata sandi memakai akun uji. */
export async function masukCepat(username: string, klien: InfoKlien): Promise<HasilMasuk> {
  if (process.env.NODE_ENV === "production") throw new Error("Masuk cepat tidak tersedia di produksi.");
  const d = db();
  const akun = await repo.cariUsername(d, username);
  if (!akun || !akun.aktif) return { ok: false, pesan: "Akun uji belum ada. Jalankan npm run db:seed." };
  const peran = peranAwal(await ambilCakupanPeran(d, akun.id));
  if (!peran) return { ok: false, pesan: PESAN.tanpaPeran };
  const { token } = await d.transaction().execute(async (tx) => {
    const s = await buatSesi(tx, { penggunaId: akun.id, peranAktif: peran, ...klien });
    await catatAudit(tx, { penggunaId: akun.id, peran, aksi: "autentikasi.masuk-cepat", entitas: "sesi", entitasId: s.sesiId, ip: klien.ip });
    return s;
  });
  return { ok: true, token, wajibGantiSandi: akun.wajib_ganti_sandi };
}

export async function keluar(u: Pick<PenggunaSesi, "id" | "sesiId" | "peranAktif">, klien: InfoKlien) {
  await db().transaction().execute(async (tx) => {
    await cabutSesi(tx, u.sesiId, "keluar");
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "autentikasi.keluar", entitas: "sesi", entitasId: u.sesiId, ip: klien.ip });
  });
}

export async function gantiPeran(u: PenggunaSesi, peran: string, klien: InfoKlien): Promise<boolean> {
  if (!adalahPeran(peran) || !u.semuaPeran.some((c) => c.peran === peran)) return false;
  await db().transaction().execute(async (tx) => {
    await gantiPeranAktif(tx, u.sesiId, peran as KodePeran);
    await catatAudit(tx, { penggunaId: u.id, peran, aksi: "autentikasi.ganti-peran", dataLama: { peran: u.peranAktif }, dataBaru: { peran }, ip: klien.ip });
  });
  return true;
}

export type HasilGantiSandi = { ok: true } | { ok: false; kolom: "sandiLama" | "sandiBaru"; pesan: string };

/** Mengganti kata sandi sendiri. Semua sesi lain akun ini ikut dicabut. */
export async function gantiSandi(u: PenggunaSesi, input: InputGantiSandi, klien: InfoKlien): Promise<HasilGantiSandi> {
  const d = db();
  const akun = await repo.ambilHashSandi(d, u.id);
  if (!akun || !(await cocokSandi(akun.hash_sandi, input.sandiLama))) {
    return { ok: false, kolom: "sandiLama", pesan: PESAN.sandiLamaSalah };
  }
  const baru = input.sandiBaru.toLowerCase();
  if (baru === akun.username || (akun.nip && baru === akun.nip) || (akun.email && baru === akun.email)) {
    return { ok: false, kolom: "sandiBaru", pesan: PESAN.sandiSamaPengenal };
  }
  const hash = await hashSandi(input.sandiBaru);
  await d.transaction().execute(async (tx) => {
    await repo.simpanSandiBaru(tx, u.id, hash);
    await cabutSemuaSesi(tx, u.id, "ganti-sandi", u.sesiId);
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "autentikasi.ganti-sandi", entitas: "pengguna", entitasId: u.id, ip: klien.ip });
  });
  return { ok: true };
}

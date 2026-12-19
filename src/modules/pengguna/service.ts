import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import type { KodePeran, PenggunaSesi } from "@/core/auth/peran";
import { hashSandi } from "@/core/auth/sandi";
import { cabutSemuaSesi, type InfoKlien } from "@/core/auth/sesi";
import { db, type DbAtauTx } from "@/core/db";
import * as repo from "./repository";
import { buatSandiSementara } from "./sandi-sementara";
import { PERAN_DINAS, skemaUsername, type InputAkunBaru, type InputUbahAkun } from "./schema";

// Pengelolaan akun (keputusan 0006, diubah 0011). Hanya Admin, untuk semua akun kecuali miliknya
// sendiri. Yang memeriksa atau menilai tidak boleh bisa mengambil alih akun yang mengirim berkas.

export const PERAN_KELOLA_AKUN = ["admin"] as const;

export function pastikanKelolaAkun(u: PenggunaSesi): void {
  if (!(PERAN_KELOLA_AKUN as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
}

/** Akun dinas = semua perannya peran OPD. Akun rangkap (mis. Kepala Bappeda yang juga koordinator) termasuk akun Tim. */
export const akunDinas = (peran: readonly string[]) => peran.length > 0 && peran.every((p) => (PERAN_DINAS as readonly string[]).includes(p));

/** Boleh tidaknya `u` mengelola akun dengan id ini (dipakai layar dan service). */
export const bolehKelolaAkun = (u: Pick<PenggunaSesi, "id" | "peranAktif">, id: string) =>
  u.peranAktif === "admin" && id !== u.id;

type Gagal = { ok: false; pesan: string; kolom?: "username" | "nip" | "email" | "opdId" | "dimensi" };
export type HasilSandi = { ok: true; username: string; email: string | null; nama: string; sandi: string } | Gagal;
export type HasilAkun = { ok: true; pesan: string } | Gagal;

const PESAN_PAKAI = {
  username: "Username ini sudah dipakai akun lain.",
  nip: "NIP ini sudah dipakai akun lain.",
  email: "Email ini sudah dipakai akun lain.",
} as const;

/** Dua penyimpanan bersamaan bisa lolos pemeriksaan awal; batas UNIQUE database jadi penjaga terakhir. */
function galatUnik(e: unknown): Gagal {
  const x = e as { code?: string; constraint?: string };
  if (x?.code !== "23505") throw e;
  const kolom = x.constraint?.includes("email") ? "email" : x.constraint?.includes("nip") ? "nip" : "username";
  return { ok: false, kolom, pesan: PESAN_PAKAI[kolom] };
}

async function ambilAkun(tx: DbAtauTx, u: PenggunaSesi, id: string) {
  return bolehKelolaAkun(u, id) ? await repo.kunciAkun(tx, id) : null;
}
const bukanWewenang = (u: PenggunaSesi, id: string): Gagal => ({
  ok: false,
  pesan: u.id === id ? "Akun Anda sendiri tidak bisa diubah dari sini. Kata sandi diganti di menu Akun." : "Akun ini tidak ditemukan.",
});

/** Baris peran yang disimpan. Koordinator: satu baris per dimensi, ditambah Kepala OPD bila OPD-nya dipilih. */
function barisPeran(i: InputAkunBaru): { peran: KodePeran; opdId: string | null; dimensiNo: number | null }[] {
  if (i.peran === "koordinator") {
    const dimensi = [...new Set(i.dimensi)].sort((a, b) => a - b).map((n) => ({ peran: i.peran, opdId: null, dimensiNo: n }));
    return i.opdId ? [...dimensi, { peran: "kepala_opd", opdId: i.opdId, dimensiNo: null }] : dimensi;
  }
  return [{ peran: i.peran, opdId: akunDinas([i.peran]) ? i.opdId : null, dimensiNo: null }];
}

/** Membuat akun dengan kata sandi sementara (hanya dikembalikan sekali, tidak pernah disimpan atau dicatat). */
export async function buatAkun(u: PenggunaSesi, input: InputAkunBaru, klien: InfoKlien): Promise<HasilSandi> {
  pastikanKelolaAkun(u);
  const d = db();
  const peran = barisPeran(input);
  if (peran.length === 0) return { ok: false, kolom: "dimensi", pesan: "Pilih minimal satu dimensi." };
  const opdId = peran.find((p) => p.peran === "operator" || p.peran === "kepala_opd")?.opdId;
  if (opdId !== undefined && !(opdId && (await repo.opdAktif(d, opdId)))) return { ok: false, kolom: "opdId", pesan: "Perangkat daerah tidak ditemukan." };
  if (await repo.terpakai(d, "username", input.username)) return { ok: false, kolom: "username", pesan: PESAN_PAKAI.username };
  if (input.nip && (await repo.terpakai(d, "nip", input.nip))) return { ok: false, kolom: "nip", pesan: PESAN_PAKAI.nip };
  if (input.email && (await repo.terpakai(d, "email", input.email))) return { ok: false, kolom: "email", pesan: PESAN_PAKAI.email };

  const sandi = buatSandiSementara();
  const hash = await hashSandi(sandi);
  try {
    await d.transaction().execute(async (tx) => {
      const id = await repo.tambahAkun(tx, { username: input.username, nama: input.nama, nip: input.nip, email: input.email, jabatan: input.jabatan, hash, peran });
      await catatAudit(tx, {
        penggunaId: u.id, peran: u.peranAktif, aksi: "pengguna.buat", entitas: "pengguna", entitasId: id, ip: klien.ip,
        dataBaru: { username: input.username, nama: input.nama, nip: input.nip, email: input.email, jabatan: input.jabatan, peran },
      });
    });
  } catch (e) {
    return galatUnik(e);
  }
  return { ok: true, username: input.username, email: input.email, nama: input.nama, sandi };
}

export async function ubahAkun(u: PenggunaSesi, input: InputUbahAkun, klien: InfoKlien): Promise<HasilAkun> {
  pastikanKelolaAkun(u);
  const { id, ...baru } = input;
  try {
    return await db().transaction().execute(async (tx): Promise<HasilAkun> => {
      const akun = await ambilAkun(tx, u, id);
      if (!akun) return bukanWewenang(u, id);
      if (baru.nip && (await repo.terpakai(tx, "nip", baru.nip, id))) return { ok: false, kolom: "nip", pesan: PESAN_PAKAI.nip };
      if (baru.email && (await repo.terpakai(tx, "email", baru.email, id))) return { ok: false, kolom: "email", pesan: PESAN_PAKAI.email };
      await repo.ubahAkun(tx, id, baru);
      await catatAudit(tx, {
        penggunaId: u.id, peran: u.peranAktif, aksi: "pengguna.ubah", entitas: "pengguna", entitasId: id, ip: klien.ip,
        dataLama: { nama: akun.nama, nip: akun.nip, email: akun.email, jabatan: akun.jabatan }, dataBaru: baru,
      });
      return { ok: true, pesan: "Data akun disimpan." };
    });
  } catch (e) {
    return galatUnik(e);
  }
}

/** Tangguhkan: akun tidak bisa masuk dan langsung dikeluarkan dari semua perangkat. Data isiannya tetap ada. */
export async function aturAktif(u: PenggunaSesi, id: string, aktif: boolean, klien: InfoKlien): Promise<HasilAkun> {
  pastikanKelolaAkun(u);
  return db().transaction().execute(async (tx): Promise<HasilAkun> => {
    const akun = await ambilAkun(tx, u, id);
    if (!akun) return bukanWewenang(u, id);
    if (akun.aktif === aktif) return { ok: false, pesan: aktif ? "Akun ini sudah aktif." : "Akun ini sudah ditangguhkan." };
    await repo.aturAktif(tx, id, aktif);
    if (!aktif) await cabutSemuaSesi(tx, id, "ditangguhkan");
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: aktif ? "pengguna.aktifkan" : "pengguna.tangguhkan", entitas: "pengguna", entitasId: id, ip: klien.ip,
      dataLama: { aktif: akun.aktif }, dataBaru: { aktif },
    });
    return { ok: true, pesan: aktif ? "Akun diaktifkan. Pengguna bisa masuk lagi." : "Akun ditangguhkan dan dikeluarkan dari semua perangkat." };
  });
}

export async function resetSandi(u: PenggunaSesi, id: string, klien: InfoKlien): Promise<HasilSandi> {
  pastikanKelolaAkun(u);
  const sandi = buatSandiSementara();
  const hash = await hashSandi(sandi);
  return db().transaction().execute(async (tx): Promise<HasilSandi> => {
    const akun = await ambilAkun(tx, u, id);
    if (!akun) return bukanWewenang(u, id);
    if (!akun.aktif) return { ok: false, pesan: "Akun sedang ditangguhkan. Aktifkan dulu, baru reset kata sandinya." };
    await repo.simpanSandiSementara(tx, id, hash);
    await cabutSemuaSesi(tx, id, "reset-sandi");
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "pengguna.reset-sandi", entitas: "pengguna", entitasId: id, ip: klien.ip });
    return { ok: true, username: akun.username, email: akun.email, nama: akun.nama, sandi };
  });
}

/** Admin pertama, dari perintah server (scripts/buat-admin.ts). Ditolak bila sudah ada admin aktif. */
export async function buatAdminPertama(input: { username: string; nama: string }): Promise<HasilSandi> {
  const d = db();
  const v = skemaUsername.safeParse(input.username);
  if (!v.success) return { ok: false, kolom: "username", pesan: v.error.issues[0]!.message };
  const nama = input.nama.trim();
  if (nama.length < 3) return { ok: false, pesan: "Isi nama lengkap (minimal 3 huruf)." };
  if (await repo.adaAdminAktif(d)) return { ok: false, pesan: "Sudah ada admin aktif. Admin berikutnya dibuat dari menu Pengguna." };
  if (await repo.terpakai(d, "username", v.data)) return { ok: false, kolom: "username", pesan: PESAN_PAKAI.username };
  const sandi = buatSandiSementara();
  const hash = await hashSandi(sandi);
  await d.transaction().execute(async (tx) => {
    const id = await repo.tambahAkun(tx, { username: v.data, nama, nip: null, email: null, jabatan: null, hash, peran: [{ peran: "admin", opdId: null, dimensiNo: null }] });
    await catatAudit(tx, { aksi: "pengguna.admin-pertama", entitas: "pengguna", entitasId: id, dataBaru: { username: v.data, nama } });
  });
  return { ok: true, username: v.data, email: null, nama, sandi };
}

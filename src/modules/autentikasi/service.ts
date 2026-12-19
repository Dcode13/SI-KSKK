import "server-only";
import { catatAudit } from "@/core/audit";
import { KEBIJAKAN } from "@/core/auth/kebijakan";
import { adalahPeran, peranAwal, type KodePeran, type PenggunaSesi } from "@/core/auth/peran";
import { cocokSandi, hashSandi, verifikasiTiruan } from "@/core/auth/sandi";
import { ambilCakupanPeran, buatSesi, cabutSemuaSesi, cabutSesi, gantiPeranAktif, type InfoKlien } from "@/core/auth/sesi";
import { masukCepatAktif, modeProduksi } from "@/core/config/env";
import { db } from "@/core/db";
import { AKUN_UJI } from "./akun-uji";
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

/**
 * Masuk tanpa kata sandi (keputusan 0013). Selalu aktif di luar produksi; di produksi hanya bila
 * MASUK_CEPAT=aktif. Diperiksa di sini juga, bukan hanya di tampilan.
 */
export async function masukCepat(username: string, klien: InfoKlien): Promise<HasilMasuk> {
  if (!masukCepatAktif()) throw new Error("Masuk cepat tidak aktif di server ini.");
  const d = db();
  const akun = await repo.cariUsername(d, username);
  if (!akun || !akun.aktif) return { ok: false, pesan: "Akun tidak ditemukan atau sedang ditangguhkan." };
  const peran = peranAwal(await ambilCakupanPeran(d, akun.id));
  if (!peran) return { ok: false, pesan: PESAN.tanpaPeran };
  const { token } = await d.transaction().execute(async (tx) => {
    const s = await buatSesi(tx, { penggunaId: akun.id, peranAktif: peran, ...klien });
    await catatAudit(tx, { penggunaId: akun.id, peran, aksi: "autentikasi.masuk-cepat", entitas: "sesi", entitasId: s.sesiId, ip: klien.ip });
    return s;
  });
  return { ok: true, token, wajibGantiSandi: akun.wajib_ganti_sandi };
}

export interface AkunMasukCepat {
  username: string;
  /** Teks tombol atau pilihan. */
  label: string;
  /** Keterangan kecil, mis. cakupan dimensi. */
  ket: string | null;
}
export interface DataMasukCepat {
  /** true = berjalan di produksi karena MASUK_CEPAT=aktif (tampilkan peringatan). */
  produksi: boolean;
  /** Tombol pintas, satu per peran utama, urut seperti AKUN_UJI. Hanya akun yang ada dan aktif. */
  utama: { username: string; label: string }[];
  /** Semua akun aktif lainnya untuk daftar pilihan: kelompok Tim dulu, lalu per OPD. */
  lain: { judul: string; akun: AkunMasukCepat[] }[];
}

/** Urutan kelompok Tim mengikuti Lampiran SK.104.V.2026. Akun rangkap masuk kelompok pertama yang cocok. */
const KELOMPOK_TIM: { peran: KodePeran; judul: string }[] = [
  { peran: "pengarah", judul: "Pengarah" },
  { peran: "ketua", judul: "Ketua Tim" },
  { peran: "sekretaris", judul: "Sekretaris Tim" },
  { peran: "sekretariat", judul: "Sekretariat" },
  { peran: "koordinator", judul: "Koordinator Dimensi" },
  { peran: "admin", judul: "Admin" },
];

/** Daftar akun untuk kotak Masuk cepat, atau null bila masuk cepat tidak aktif. */
export async function dataMasukCepat(): Promise<DataMasukCepat | null> {
  if (!masukCepatAktif()) return null;
  const baris = await repo.daftarAkunMasukCepat(db());

  const akun = new Map<string, { username: string; nama: string; peran: Set<KodePeran>; dimensi: number[] }>();
  for (const b of baris) {
    const a = akun.get(b.username) ?? { username: b.username, nama: b.nama, peran: new Set<KodePeran>(), dimensi: [] };
    akun.set(b.username, a);
    a.peran.add(b.peran);
    if (b.dimensi_no) a.dimensi.push(b.dimensi_no);
  }

  const opd = new Map<string, { nama: string; akun: (AkunMasukCepat & { urut: number })[] }>();
  for (const b of baris) {
    if (!b.opd_id || (b.peran !== "kepala_opd" && b.peran !== "operator")) continue;
    const o = opd.get(b.opd_id) ?? { nama: b.opd_nama ?? "OPD", akun: [] };
    opd.set(b.opd_id, o);
    const rangkap = [...akun.get(b.username)!.peran].some((p) => p !== "kepala_opd" && p !== "operator");
    o.akun.push({
      username: b.username,
      label: b.peran === "kepala_opd" ? "Kepala OPD" : "Operator OPD",
      ket: rangkap ? `${b.nama}, juga anggota Tim` : b.nama,
      urut: b.peran === "kepala_opd" ? 0 : 1,
    });
  }

  const tim = KELOMPOK_TIM.map(({ peran, judul }) => ({
    judul,
    akun: [...akun.values()]
      .filter((a) => KELOMPOK_TIM.find((k) => a.peran.has(k.peran))?.peran === peran)
      // Koordinator menurut dimensi terkecilnya; kelompok lain tetap menurut nama (sort stabil).
      .sort((a, b) => (a.dimensi.length ? Math.min(...a.dimensi) : 99) - (b.dimensi.length ? Math.min(...b.dimensi) : 99))
      .map((a) => ({
        username: a.username,
        label: a.nama,
        ket: [
          a.dimensi.length ? `D${[...new Set(a.dimensi)].sort((x, y) => x - y).join(", D")}` : null,
          a.peran.has("kepala_opd") ? "Kepala OPD" : null,
          peran === "sekretaris" && a.peran.has("sekretariat") ? "Sekretariat" : null,
        ].filter(Boolean).join(" + ") || null,
      })),
  })).filter((k) => k.akun.length > 0);

  const perOpd = [...opd.values()]
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
    .map((o) => ({ judul: o.nama, akun: o.akun.sort((x, y) => x.urut - y.urut).map((x) => ({ username: x.username, label: x.label, ket: x.ket })) }));

  const utama = AKUN_UJI.filter((a) => akun.has(a.username)).map((a) => ({ username: a.username, label: a.label }));
  const diTombol = new Set(utama.map((a) => a.username));
  return {
    produksi: modeProduksi(),
    utama,
    lain: [...tim, ...perOpd]
      .map((k) => ({ judul: k.judul, akun: k.akun.filter((a) => !diTombol.has(a.username)) }))
      .filter((k) => k.akun.length > 0),
  };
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

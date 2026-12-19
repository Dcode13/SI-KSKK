// Peran pengguna dan pengecekan cakupan. Murni (tanpa database), jadi bisa
// dipakai di server, klien, dan tes.
import type { KodePeran } from "@/core/db/types";

export type { KodePeran };

/** Urutan juga menentukan peran aktif awal bila akun memegang beberapa peran. */
export const DAFTAR_PERAN: readonly KodePeran[] = [
  "sekretariat",
  "sekretaris",
  "ketua",
  "pengarah",
  "koordinator",
  "kepala_opd",
  "operator",
  "admin",
];

export const LABEL_PERAN: Record<KodePeran, string> = {
  pengarah: "Pengarah",
  ketua: "Ketua Tim",
  sekretaris: "Sekretaris Tim",
  sekretariat: "Sekretariat",
  koordinator: "Koordinator Dimensi",
  kepala_opd: "Kepala OPD",
  operator: "Operator OPD",
  admin: "Admin",
};

export function adalahPeran(x: unknown): x is KodePeran {
  return typeof x === "string" && (DAFTAR_PERAN as readonly string[]).includes(x);
}

export interface CakupanPeran {
  peran: KodePeran;
  opdId: string | null;
  opdNama: string | null;
  dimensiNo: number | null;
}

export interface PenggunaSesi {
  sesiId: string;
  id: string;
  username: string;
  nip: string | null;
  nama: string;
  jabatan: string | null;
  wajibGantiSandi: boolean;
  peranAktif: KodePeran;
  /** Semua baris peran aktif milik akun. */
  semuaPeran: CakupanPeran[];
}

/** Daftar kode peran unik milik akun, berurutan sesuai DAFTAR_PERAN. */
export function peranUnik(semua: readonly CakupanPeran[]): KodePeran[] {
  const ada = new Set(semua.map((c) => c.peran));
  return DAFTAR_PERAN.filter((p) => ada.has(p));
}

/** Peran aktif awal setelah masuk: yang pertama menurut DAFTAR_PERAN. */
export function peranAwal(semua: readonly CakupanPeran[]): KodePeran | null {
  return peranUnik(semua)[0] ?? null;
}

export interface SyaratCakupan {
  opdId?: string;
  dimensi?: number;
}

/**
 * Apakah pengguna memegang `peran` (dan, bila diminta, untuk OPD/dimensi itu).
 * Hanya memeriksa kepemilikan; peran AKTIF diperiksa terpisah oleh requireRole.
 */
export function punyaPeran(semua: readonly CakupanPeran[], peran: KodePeran, syarat: SyaratCakupan = {}): boolean {
  return semua.some(
    (c) =>
      c.peran === peran &&
      (syarat.opdId === undefined || c.opdId === syarat.opdId) &&
      (syarat.dimensi === undefined || c.dimensiNo === syarat.dimensi),
  );
}

/** Daftar OPD / dimensi yang boleh diakses peran aktif (untuk filter query). */
export function cakupanAktif(u: Pick<PenggunaSesi, "peranAktif" | "semuaPeran">) {
  const baris = u.semuaPeran.filter((c) => c.peran === u.peranAktif);
  return {
    opdIds: baris.flatMap((c) => (c.opdId ? [c.opdId] : [])),
    dimensi: baris.flatMap((c) => (c.dimensiNo ? [c.dimensiNo] : [])).sort((a, b) => a - b),
  };
}

/** Uraian singkat cakupan untuk bilah atas, mis. "Koordinator Dimensi 1 & 9". */
export function uraianPeran(u: Pick<PenggunaSesi, "peranAktif" | "semuaPeran">): string {
  const { dimensi } = cakupanAktif(u);
  const baris = u.semuaPeran.filter((c) => c.peran === u.peranAktif);
  if (u.peranAktif === "koordinator" && dimensi.length) return `Koordinator Dimensi ${dimensi.join(" & ")}`;
  const opd = baris.find((c) => c.opdNama)?.opdNama;
  if (opd) return `${LABEL_PERAN[u.peranAktif]} · ${opd}`;
  return LABEL_PERAN[u.peranAktif];
}

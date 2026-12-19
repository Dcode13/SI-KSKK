import "server-only";
import type { KodePeran, PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import * as repo from "./repository";
import { akunDinas, bolehKelolaAkun, pastikanKelolaAkun } from "./service";

export interface AkunTampil {
  id: string;
  username: string;
  nama: string;
  nip: string | null;
  email: string | null;
  jabatan: string | null;
  aktif: boolean;
  terkunci: boolean;
  belumGantiSandi: boolean;
  masukTerakhir: string | null;
  peran: { peran: KodePeran; opdId: string | null; dimensiNo: number | null }[];
  /** Semua perannya peran OPD. */
  dinas: boolean;
  /** Akun milik pengguna yang sedang membuka halaman. */
  sendiri: boolean;
  bisaDikelola: boolean;
}

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Daftar akun per perangkat daerah untuk halaman Pengguna (tanpa Next.js, bisa dites). */
export async function dataPengguna(u: PenggunaSesi) {
  pastikanKelolaAkun(u);
  const d = db();
  const [opd, akun, peran, dimensi] = await Promise.all([repo.daftarOpd(d), repo.daftarAkun(d), repo.daftarPeran(d), repo.daftarDimensi(d)]);
  const sekarang = Date.now();
  const semua: AkunTampil[] = akun.map((a) => {
    const milik = peran.filter((p) => p.pengguna_id === a.id).map((p) => ({ peran: p.peran, opdId: p.opd_id, dimensiNo: p.dimensi_no }));
    return {
      id: a.id, username: a.username, nama: a.nama, nip: a.nip, email: a.email, jabatan: a.jabatan, aktif: a.aktif,
      terkunci: a.terkunci_sampai !== null && a.terkunci_sampai.getTime() > sekarang,
      belumGantiSandi: a.wajib_ganti_sandi,
      masukTerakhir: a.masuk_terakhir ? formatWaktu(a.masuk_terakhir) : null,
      peran: milik, dinas: akunDinas(milik.map((p) => p.peran)), sendiri: a.id === u.id, bisaDikelola: bolehKelolaAkun(u, a.id),
    };
  });
  const perOpd = opd.map((o) => ({ ...o, akun: semua.filter((a) => a.peran.some((p) => p.opdId === o.id)) }));
  return {
    perOpd,
    dimensi,
    semua,
    tim: semua.filter((a) => !a.dinas),
    jumlah: {
      opd: opd.length,
      opdBerakun: perOpd.filter((o) => o.akun.some((a) => a.aktif)).length,
      aktif: semua.filter((a) => a.dinas && a.aktif).length,
      ditangguhkan: semua.filter((a) => !a.aktif).length,
    },
  };
}

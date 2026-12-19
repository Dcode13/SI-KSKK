// Akun uji untuk pengembangan dan tes (dibuat `npm run db:seed`). Satu akun per peran,
// ditambah Kepala Bappeda yang memegang beberapa peran sekaligus. Kotak "Masuk cepat"
// memakai label daftar ini untuk tombol pintasnya (bila akunnya ada dan aktif); akun aktif
// lainnya dari database masuk ke daftar pilihan (keputusan 0013).
import type { KodePeran } from "@/core/auth/peran";

export interface AkunUji {
  username: string;
  nama: string;
  jabatan: string;
  label: string;
  nip?: string;
  peran: { peran: KodePeran; opdKode?: string; dimensi?: number }[];
}

export const AKUN_UJI: readonly AkunUji[] = [
  { username: "operator.dkp", nama: "Operator Dinas Ketahanan Pangan", jabatan: "Operator OPD", label: "Operator DKP",
    peran: [{ peran: "operator", opdKode: "dkp" }] },
  { username: "kepala.dkp", nama: "Kepala Dinas Ketahanan Pangan", jabatan: "Kepala Dinas", label: "Kepala DKP", nip: "197501012000031001",
    peran: [{ peran: "kepala_opd", opdKode: "dkp" }] },
  { username: "sekretariat", nama: "Staf Bagian Administrasi Pembangunan", jabatan: "Sekretariat Tim Pengendali", label: "Sekretariat",
    peran: [{ peran: "sekretariat" }] },
  { username: "sekretaris", nama: "Asisten Ekonomi dan Pembangunan", jabatan: "Sekretaris Tim Pengendali", label: "Sekretaris Tim",
    peran: [{ peran: "sekretaris" }] },
  { username: "koordinator.pbj", nama: "Kepala Bagian PBJ", jabatan: "Koordinator Dimensi 3", label: "Koordinator D3",
    peran: [{ peran: "koordinator", dimensi: 3 }] },
  { username: "kepala.bappeda", nama: "Kepala Bappeda", jabatan: "Kepala Bappeda", label: "Kepala Bappeda (D1, D9 + OPD)", nip: "197203152000031002",
    peran: [{ peran: "koordinator", dimensi: 1 }, { peran: "koordinator", dimensi: 9 }, { peran: "kepala_opd", opdKode: "bappeda" }] },
  { username: "ketua", nama: "Sekretaris Daerah", jabatan: "Ketua Tim Pengendali", label: "Ketua Tim",
    peran: [{ peran: "ketua" }] },
  { username: "bupati", nama: "Bupati Gorontalo Utara", jabatan: "Pengarah", label: "Bupati",
    peran: [{ peran: "pengarah" }] },
  { username: "admin", nama: "Admin Aplikasi", jabatan: "Pengelola akun", label: "Admin",
    peran: [{ peran: "admin" }] },
];

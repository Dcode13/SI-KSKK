import "server-only";
import { AksesDitolak } from "@/core/auth/galat";
import type { PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import { dataPeriodeBerjalan } from "@/modules/master";
import * as repo from "./repository";
import { PERAN_SEKRETARIAT } from "./service";

// Data halaman Sekretariat: kegiatan khusus OPD per status (tanpa Next.js, bisa dites).

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export async function dataKegiatanSekretariat(u: PenggunaSesi) {
  if (!(PERAN_SEKRETARIAT as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { periode: null } as const;
  const baris = await repo.kegiatanPeriode(db(), periode.tahun);
  const kegiatan = baris.map((k) => ({
    id: k.id, status: k.status, opdNama: k.opd_nama, opd: k.opd_singkatan || k.opd_nama, dimensiNo: k.dimensi_no, dimensiNama: k.dimensi_nama,
    kode: k.kode, langkah: k.langkah, variabel: k.variabel, sumberBukti: k.sumber_bukti, batas: k.batas, target: k.target_ketepatan,
    catatan: k.catatan_sekretariat, diajukanPada: k.diajukan_pada ? formatWaktu(k.diajukan_pada) : null, dibuatOleh: k.dibuat_oleh_nama,
  }));
  const jumlah = { diajukan: 0, disahkan: 0, dikembalikan: 0, draf: 0 };
  for (const k of kegiatan) jumlah[k.status]++;
  return { periode, kegiatan, jumlah } as const;
}

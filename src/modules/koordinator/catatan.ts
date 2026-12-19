import "server-only";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import { selisihHari } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan } from "@/modules/master";
import { dataLangkahOpd } from "@/modules/rencana-opd";
import * as repo from "./repository";

// Catatan Koordinator untuk OPD: masalah yang melibatkannya dan rekomendasi per langkah, dengan
// tanda belum dibaca per akun. Tanda hilang saat catatannya dibuka, bukan saat menunya dibuka.

export const PERAN_BACA_CATATAN = ["operator", "kepala_opd"] as const;

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function opdPembaca(u: PenggunaSesi): string {
  const opdId = cakupanAktif(u).opdIds[0];
  if (!(PERAN_BACA_CATATAN as readonly string[]).includes(u.peranAktif) || !opdId) throw new AksesDitolak();
  return opdId;
}

/** Angka merah di menu: jumlah catatan yang belum dibaca akun ini (atau berubah sejak dibaca). */
export async function jumlahCatatanBaru(u: PenggunaSesi): Promise<number> {
  const opdId = opdPembaca(u);
  const periode = await dataPeriodeBerjalan();
  return periode ? repo.hitungBelumDibaca(db(), periode.tahun, opdId, u.id) : 0;
}

export type TandaBaca = "baru" | "diperbarui" | null;

export async function dataCatatanOpd(u: PenggunaSesi, hariIni: string) {
  const opdId = opdPembaca(u);
  const d = db();
  const data = await dataLangkahOpd([opdId], hariIni);
  if (!data) return { periode: null } as const;
  const tahun = data.periode.tahun;
  const [masalah, rekomendasi, dibaca] = await Promise.all([
    repo.masalahSatuOpd(d, tahun, opdId), repo.rekomendasi(d, tahun, [opdId]), repo.dibacaPengguna(d, u.id),
  ]);
  const tanda = (id: string, versi: number): TandaBaca => {
    const b = dibaca.find((x) => x.masalah_id === id || x.rekomendasi_id === id);
    return !b ? "baru" : b.versi < versi ? "diperbarui" : null;
  };
  const langkah = data.perOpd.get(opdId)!.langkah;
  return {
    periode: data.periode,
    masalah: masalah.map((m) => ({
      id: m.id, versi: m.versi, tanda: tanda(m.id, m.versi), judul: m.judul, dimensiNo: m.dimensi_no, penyebab: m.penyebab, tindakLanjut: m.tindak_lanjut,
      penanggungJawab: m.penanggung_jawab, tenggat: m.tenggat, lewatTenggat: m.status !== "selesai" && m.tenggat !== null && selisihHari(m.tenggat, hariIni) > 0,
      status: m.status, hasil: m.hasil, dibuatPada: formatWaktu(m.dibuat_pada), dibuatOleh: m.dibuat_oleh_nama,
    })),
    rekomendasi: rekomendasi.map((r) => {
      const l = langkah.find((x) => x.kunci === r.kunci);
      return {
        id: r.id, versi: 1, tanda: tanda(r.id, 1), isi: r.isi, dimensiNo: r.dimensi_no, langkah: `${l?.kode ? `${l.kode}. ` : ""}${r.langkah_nama ?? ""}`,
        waktu: formatWaktu(r.dibuat_pada), nama: r.nama,
        href: l ? `/rencana-aksi?dimensi=${l.dimensiNo}&bagian=${encodeURIComponent(l.grup.kunci)}&buka=${l.kunci}` : null,
      };
    }),
  } as const;
}

export interface CatatanDibuka { jenis: "masalah" | "rekomendasi"; id: string; versi: number }

/** Menandai catatan sudah dibaca akun ini. Catatan milik OPD lain diabaikan. */
export async function tandaiDibaca(u: PenggunaSesi, daftar: readonly CatatanDibuka[]): Promise<void> {
  const opdId = opdPembaca(u);
  await db().transaction().execute(async (tx) => {
    for (const c of daftar) {
      const versi = await repo.versiCatatan(tx, c.jenis, c.id, opdId);
      // Versi yang benar-benar dilihat, bukan versi terbaru: perubahan sesudahnya tetap bertanda.
      if (versi !== null) await repo.simpanDibaca(tx, { penggunaId: u.id, jenis: c.jenis, id: c.id, versi: Math.min(c.versi, versi) });
    }
  });
}

export interface Pembaca { nama: string; opdNama: string; dibaca: string | null }

/** Untuk Koordinator: akun OPD terkait dan kapan mereka membaca versi terbaru (null = belum). Pemanggil sudah memeriksa hak. */
export async function pembacaCatatan(jenis: CatatanDibuka["jenis"], id: string, versi: number, opdIds: readonly string[]): Promise<Pembaca[]> {
  const baris = await repo.pembacaOpd(db(), jenis, id, opdIds);
  return baris.map((b) => ({ nama: b.nama, opdNama: b.opd_nama, dibaca: b.dibaca_pada && b.versi !== null && b.versi >= versi ? formatWaktu(b.dibaca_pada) : null }));
}

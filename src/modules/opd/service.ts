import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import type { PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import * as repo from "./repository";
import type { InputOpd } from "./schema";
import { uraiDaftar } from "./urai";

// Daftar perangkat daerah, dikelola Admin (keputusan 0010).

export const PERAN_KELOLA_OPD = ["admin"] as const;
function pastikanKelola(u: PenggunaSesi): void {
  if (!(PERAN_KELOLA_OPD as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
}

export type Hasil = { ok: true; pesan: string } | { ok: false; pesan: string; kolom?: string; rincian?: string[] };
const TIDAK_ADA: Hasil = { ok: false, pesan: "Perangkat daerah tidak ditemukan." };
const kodeGalat = (e: unknown) => (e as { code?: string }).code;

export async function dataOpd(u: PenggunaSesi) {
  pastikanKelola(u);
  const opd = await repo.daftar(db());
  return {
    opd,
    jumlah: { aktif: opd.filter((o) => o.aktif).length, nonaktif: opd.filter((o) => !o.aktif).length, tanpaAkun: opd.filter((o) => o.aktif && o.akun === 0).length },
  };
}

/** Menambah satu atau banyak OPD sekaligus. Semua tersimpan, atau tidak ada yang tersimpan. */
export async function tambahOpd(u: PenggunaSesi, teks: string, klien: InfoKlien): Promise<Hasil> {
  pastikanKelola(u);
  try {
    return await db().transaction().execute(async (tx): Promise<Hasil> => {
      const { baris, galat } = uraiDaftar(teks, await repo.kodeTerpakai(tx));
      if (baris.length) {
        for (const a of await repo.namaTerpakai(tx, baris.map((b) => b.nama))) galat.push(`"${a.nama}" sudah ada${a.aktif ? "" : " (nonaktif, tinggal diaktifkan lagi)"}.`);
      }
      if (galat.length) return { ok: false, pesan: "Belum ada yang disimpan. Perbaiki dulu:", rincian: galat.slice(0, 20) };
      const id = await repo.tambah(tx, baris);
      await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "opd.tambah", entitas: "opd", entitasId: id.length === 1 ? id[0]!.id : undefined, ip: klien.ip, dataBaru: baris });
      return { ok: true, pesan: `${baris.length} perangkat daerah ditambahkan.` };
    });
  } catch (e) {
    if (kodeGalat(e) === "23505") return { ok: false, pesan: "Daftar OPD baru saja diubah orang lain. Muat ulang halaman, lalu coba lagi." };
    throw e;
  }
}

export async function ubahOpd(u: PenggunaSesi, i: InputOpd, klien: InfoKlien): Promise<Hasil> {
  pastikanKelola(u);
  const { id, ...baru } = i;
  try {
    return await db().transaction().execute(async (tx): Promise<Hasil> => {
      const o = await repo.kunci(tx, id);
      if (!o) return TIDAK_ADA;
      if ((await repo.namaTerpakai(tx, [baru.nama], id)).length) return { ok: false, kolom: "nama", pesan: "Nama ini sudah dipakai perangkat daerah lain." };
      await repo.ubah(tx, id, baru);
      await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "opd.ubah", entitas: "opd", entitasId: id, ip: klien.ip, dataLama: { nama: o.nama, singkatan: o.singkatan, kode: o.kode }, dataBaru: baru });
      return { ok: true, pesan: "Perubahan disimpan." };
    });
  } catch (e) {
    if (kodeGalat(e) === "23505") return { ok: false, kolom: "kode", pesan: "Kode ini sudah dipakai perangkat daerah lain." };
    throw e;
  }
}

/**
 * Nonaktif: hilang dari rekap dan semua pilihan, dan peran OPD-nya tidak berlaku (lihat ambilCakupanPeran).
 * Isian, nilai, dan akunnya tetap tersimpan dan pulih bila diaktifkan lagi.
 */
export async function aturAktifOpd(u: PenggunaSesi, id: string, aktif: boolean, klien: InfoKlien): Promise<Hasil> {
  pastikanKelola(u);
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const o = await repo.kunci(tx, id);
    if (!o) return TIDAK_ADA;
    if (o.aktif === aktif) return { ok: false, pesan: aktif ? "Perangkat daerah ini sudah aktif." : "Perangkat daerah ini sudah nonaktif." };
    await repo.aturAktif(tx, id, aktif);
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: aktif ? "opd.aktifkan" : "opd.nonaktifkan", entitas: "opd", entitasId: id, ip: klien.ip, dataLama: { aktif: o.aktif }, dataBaru: { aktif } });
    return { ok: true, pesan: aktif ? `${o.nama} aktif lagi.` : `${o.nama} dinonaktifkan.` };
  });
}

/** Hanya untuk OPD yang belum pernah dipakai; selain itu database menolak lewat relasinya. */
export async function hapusOpd(u: PenggunaSesi, id: string, klien: InfoKlien): Promise<Hasil> {
  pastikanKelola(u);
  try {
    return await db().transaction().execute(async (tx): Promise<Hasil> => {
      const o = await repo.kunci(tx, id);
      if (!o) return TIDAK_ADA;
      await repo.hapus(tx, id);
      await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "opd.hapus", entitas: "opd", entitasId: id, ip: klien.ip, dataLama: o });
      return { ok: true, pesan: `${o.nama} dihapus.` };
    });
  } catch (e) {
    if (kodeGalat(e) === "23503") return { ok: false, pesan: "Tidak bisa dihapus karena sudah punya akun, isian, atau langkah. Nonaktifkan saja." };
    throw e;
  }
}

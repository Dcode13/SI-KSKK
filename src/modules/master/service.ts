import "server-only";
import { createHash } from "node:crypto";
import { catatAudit } from "@/core/audit";
import type { PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import { bacaInstrumen, type Peringatan } from "./baca-instrumen";
import { pastikanBolehKelola } from "./permissions";
import * as repo from "./repository";
import type { InputPelaksana, InputPeristiwa } from "./schema";
import { PERISTIWA_KABUPATEN } from "./peristiwa";
import { bolehAturPelaksana } from "./pelaksana";

export type Hasil<T = object> = ({ ok: true } & T) | { ok: false; pesan: string; peringatan?: Peringatan[] };

/**
 * Impor berkas Instrumen Monev KSKK sebagai versi katalog DRAF.
 * Ditolak bila ada galat baca atau berkas yang sama persis sudah pernah diimpor.
 */
export async function imporKatalog(
  u: PenggunaSesi,
  input: { nama: string; dasarHukum: string | null; berkasNama: string; data: Uint8Array },
  klien: InfoKlien,
): Promise<Hasil<{ versiId: string }>> {
  pastikanBolehKelola(u);
  const hasil = await bacaInstrumen(input.data);
  const galat = hasil.peringatan.filter((p) => p.tingkat === "galat");
  if (galat.length) return { ok: false, pesan: "Berkas tidak bisa diimpor.", peringatan: galat };

  const sha = createHash("sha256").update(input.data).digest("hex");
  const sama = await repo.cariVersiDenganSha(db(), sha);
  if (sama) return { ok: false, pesan: `Berkas yang sama sudah diimpor sebagai "${sama.nama}".` };

  const versiId = await db().transaction().execute(async (tx) => {
    const id = await repo.simpanVersiBaru(tx, { nama: input.nama, dasarHukum: input.dasarHukum, berkasNama: input.berkasNama, sha, olehId: u.id }, hasil.subbab, hasil.langkah);
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.impor-katalog", entitas: "katalog_versi", entitasId: id, ip: klien.ip,
      dataBaru: { nama: input.nama, berkas: input.berkasNama, subbab: hasil.subbab.length, langkah: hasil.langkah.length },
    });
    return id;
  });
  return { ok: true, versiId };
}

/** Draf → berlaku. Versi berlaku sebelumnya menjadi arsip. */
export async function tetapkanKatalog(u: PenggunaSesi, versiId: string, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  return db().transaction().execute(async (tx) => {
    const v = await tx.selectFrom("katalog_versi").select(["id", "status", "nama"]).where("id", "=", versiId).forUpdate().executeTakeFirst();
    if (!v) return { ok: false, pesan: "Versi katalog tidak ditemukan." };
    if (v.status !== "draf") return { ok: false, pesan: "Hanya versi draf yang bisa ditetapkan." };
    const lama = await repo.versiBerlaku(tx);
    await repo.arsipkanVersiBerlaku(tx);
    await repo.tetapkanVersiBerlaku(tx, versiId);
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.tetapkan-katalog", entitas: "katalog_versi", entitasId: versiId, ip: klien.ip,
      dataLama: lama ? { berlaku: lama.id } : undefined, dataBaru: { berlaku: versiId },
    });
    return { ok: true };
  });
}

/** Hanya draf yang belum dipakai periode yang boleh dihapus. */
export async function hapusKatalogDraf(u: PenggunaSesi, versiId: string, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  return db().transaction().execute(async (tx) => {
    const v = await tx.selectFrom("katalog_versi").select(["status", "nama", "berkas_nama"]).where("id", "=", versiId).forUpdate().executeTakeFirst();
    if (!v) return { ok: false, pesan: "Versi katalog tidak ditemukan." };
    if (v.status !== "draf") return { ok: false, pesan: "Versi yang sudah ditetapkan tidak bisa dihapus." };
    const dipakai = await tx.selectFrom("periode").select("tahun").where("katalog_versi_id", "=", versiId).executeTakeFirst();
    if (dipakai) return { ok: false, pesan: `Versi ini dipakai periode ${dipakai.tahun}.` };
    await repo.hapusVersi(tx, versiId);
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.hapus-katalog", entitas: "katalog_versi", entitasId: versiId, ip: klien.ip,
      dataLama: { nama: v.nama, berkas: v.berkas_nama },
    });
    return { ok: true };
  });
}

/** Periode baru berstatus persiapan dan memakai katalog yang sedang berlaku (bila ada). */
export async function buatPeriode(u: PenggunaSesi, tahun: number, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  if (await repo.ambilPeriode(db(), tahun)) return { ok: false, pesan: `Periode ${tahun} sudah ada.` };
  await db().transaction().execute(async (tx) => {
    const berlaku = await repo.versiBerlaku(tx);
    await repo.simpanPeriode(tx, tahun, berlaku?.id ?? null);
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.buat-periode", entitas: "periode", entitasId: String(tahun), ip: klien.ip,
      dataBaru: { tahun, katalog: berlaku?.id ?? null },
    });
  });
  return { ok: true };
}

/**
 * Persiapan → berjalan. Katalog periode diikat ke versi yang berlaku saat ini
 * dan tidak berubah lagi selama periode berjalan. Hanya satu periode berjalan.
 */
export async function mulaiPeriode(u: PenggunaSesi, tahun: number, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  return db().transaction().execute(async (tx) => {
    const p = await tx.selectFrom("periode").selectAll().where("tahun", "=", tahun).forUpdate().executeTakeFirst();
    if (!p) return { ok: false, pesan: "Periode tidak ditemukan." };
    if (p.status !== "persiapan") return { ok: false, pesan: "Hanya periode persiapan yang bisa dimulai." };
    const lain = await repo.periodeBerjalan(tx);
    if (lain) return { ok: false, pesan: `Periode ${lain.tahun} masih berjalan. Tutup dulu sebelum memulai periode lain.` };
    const berlaku = await repo.versiBerlaku(tx);
    if (!berlaku) return { ok: false, pesan: "Belum ada katalog Instrumen yang berlaku. Impor dan tetapkan katalog dulu." };
    await repo.ubahPeriode(tx, tahun, { status: "berjalan", katalog_versi_id: berlaku.id });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.mulai-periode", entitas: "periode", entitasId: String(tahun), ip: klien.ip,
      dataLama: { status: p.status, katalog: p.katalog_versi_id }, dataBaru: { status: "berjalan", katalog: berlaku.id },
    });
    return { ok: true };
  });
}

export async function tutupPeriode(u: PenggunaSesi, tahun: number, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  return db().transaction().execute(async (tx) => {
    const p = await tx.selectFrom("periode").select("status").where("tahun", "=", tahun).forUpdate().executeTakeFirst();
    if (!p) return { ok: false, pesan: "Periode tidak ditemukan." };
    if (p.status !== "berjalan") return { ok: false, pesan: "Hanya periode berjalan yang bisa ditutup." };
    await repo.ubahPeriode(tx, tahun, { status: "ditutup" });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.tutup-periode", entitas: "periode", entitasId: String(tahun), ip: klien.ip,
      dataLama: { status: "berjalan" }, dataBaru: { status: "ditutup" },
    });
    return { ok: true };
  });
}

/**
 * Memindah periode persiapan/berjalan ke tahun lain beserta seluruh datanya (isian, kegiatan khusus,
 * rincian tahapan, rekomendasi, masalah, arahan), mis. periode yang telanjur dibuat dengan tahun salah.
 * Batas langkah Instrumen dihitung ulang terhadap tahun baru; tanggal yang diisi pengguna tidak diubah.
 * Periode yang sudah ditutup adalah arsip dan tidak bisa dipindah.
 */
export async function ubahTahunPeriode(u: PenggunaSesi, lama: number, baru: number, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  if (lama === baru) return { ok: false, pesan: `Periode sudah bertahun ${baru}.` };
  return db().transaction().execute(async (tx) => {
    const p = await tx.selectFrom("periode").select("status").where("tahun", "=", lama).forUpdate().executeTakeFirst();
    if (!p) return { ok: false, pesan: "Periode tidak ditemukan." };
    if (p.status === "ditutup") return { ok: false, pesan: "Periode yang sudah ditutup tidak bisa diubah tahunnya." };
    if (await repo.ambilPeriode(tx, baru)) return { ok: false, pesan: `Periode ${baru} sudah ada.` };
    await repo.pindahTahunPeriode(tx, lama, baru);
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "master.ubah-tahun-periode", entitas: "periode", entitasId: String(baru), ip: klien.ip,
      dataLama: { tahun: lama }, dataBaru: { tahun: baru },
    });
    return { ok: true };
  });
}

/**
 * Menetapkan pelaksana langkah satu dimensi. Versi arsip hanya bisa diubah selama masih dipakai
 * periode yang belum ditutup (lihat bolehAturPelaksana).
 * Hanya baris yang berubah yang disimpan; semuanya dalam satu transaksi dan satu entri audit.
 */
export async function aturPelaksana(u: PenggunaSesi, input: InputPelaksana, klien: InfoKlien): Promise<Hasil<{ diubah: number }>> {
  pastikanBolehKelola(u);
  const { versiId, dimensiNo, baris } = input;
  return db().transaction().execute(async (tx) => {
    const v = await tx.selectFrom("katalog_versi").select("status").where("id", "=", versiId).forUpdate().executeTakeFirst();
    if (!v) return { ok: false, pesan: "Versi katalog tidak ditemukan." };
    if (!bolehAturPelaksana(v.status, await repo.dipakaiPeriodeAktif(tx, versiId))) {
      return { ok: false, pesan: "Katalog arsip yang tidak dipakai periode aktif tidak bisa diubah." };
    }

    const ada = new Map((await repo.langkahVersi(tx, versiId, dimensiNo)).map((l) => [l.id, l]));
    const peta = await repo.petaOpdLangkah(tx, versiId);
    const opdSah = new Set((await repo.daftarOpd(tx)).filter((o) => o.aktif).map((o) => o.id));

    const kurangOpd: string[] = [];
    const ubah: { id: string; lama: string; baru: string; opd: string[] }[] = [];
    for (const b of baris) {
      const l = ada.get(b.id);
      if (!l) return { ok: false, pesan: "Ada langkah yang bukan milik dimensi ini." };
      const opd = b.pelaksana === "opd_tertentu" ? [...new Set(b.opd)].sort() : [];
      if (opd.some((o) => !opdSah.has(o))) return { ok: false, pesan: "Ada OPD yang tidak dikenal atau nonaktif." };
      if (b.pelaksana === "opd_tertentu" && opd.length === 0) {
        kurangOpd.push(l.no_asli ? `no. ${l.no_asli}` : `"${l.langkah}"`);
        continue;
      }
      const opdLama = [...(peta.get(b.id) ?? [])].sort();
      if (l.pelaksana !== b.pelaksana || opdLama.join() !== opd.join()) ubah.push({ id: b.id, lama: l.pelaksana, baru: b.pelaksana, opd });
    }
    if (kurangOpd.length) return { ok: false, pesan: `Pilih minimal satu OPD untuk langkah ${kurangOpd.join(", ")}.` };

    for (const x of ubah) await repo.ubahPelaksana(tx, x.id, x.baru as InputPelaksana["baris"][number]["pelaksana"], x.opd);
    if (ubah.length) {
      await catatAudit(tx, {
        penggunaId: u.id, peran: u.peranAktif, aksi: "master.atur-pelaksana", entitas: "katalog_versi", entitasId: versiId, ip: klien.ip,
        dataBaru: { dimensi: dimensiNo, diubah: ubah.map(({ id, lama, baru, opd }) => ({ id, lama, baru, opd })) },
      });
    }
    return { ok: true, diubah: ubah.length };
  });
}

/** Mencatat tanggal peristiwa kabupaten (mis. pelantikan Bupati). Tanggal yang sama tidak dicatat dua kali. */
export async function catatPeristiwa(u: PenggunaSesi, input: InputPeristiwa, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  const def = PERISTIWA_KABUPATEN.find((p) => p.kunci === input.kunci);
  if (!def) return { ok: false, pesan: "Peristiwa tidak dikenal." };
  return db().transaction().execute(async (tx) => {
    const id = await repo.simpanPeristiwa(tx, { ...input, olehId: u.id });
    if (!id) return { ok: false, pesan: `${def.label} tanggal itu sudah tercatat.` };
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "master.catat-peristiwa", entitas: "peristiwa", entitasId: id, ip: klien.ip, dataBaru: input });
    return { ok: true };
  });
}

export async function hapusPeristiwa(u: PenggunaSesi, id: string, klien: InfoKlien): Promise<Hasil> {
  pastikanBolehKelola(u);
  return db().transaction().execute(async (tx) => {
    const lama = await repo.hapusPeristiwa(tx, id);
    if (!lama) return { ok: false, pesan: "Tanggal peristiwa tidak ditemukan." };
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "master.hapus-peristiwa", entitas: "peristiwa", entitasId: id, ip: klien.ip, dataLama: lama });
    return { ok: true };
  });
}

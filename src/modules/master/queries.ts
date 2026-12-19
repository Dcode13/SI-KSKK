import "server-only";
import { requireRole } from "@/core/auth/saat-ini";
import { db, type JenisBatasDb } from "@/core/db";
import { periksaLangkah } from "./baca-instrumen";
import { PERAN_KELOLA_MASTER, PERAN_LIHAT_KATALOG } from "./permissions";
import * as repo from "./repository";
import type { AturanBatas } from "./aturan-batas";
import { batasRelatifUntukTahun, kunciPeristiwa, PERISTIWA_KABUPATEN } from "./peristiwa";
import { cariOpdUsulan, usulanPelaksana } from "./usulan-pelaksana";
import { bolehAturPelaksana } from "./pelaksana";

export async function halamanMaster() {
  await requireRole(PERAN_KELOLA_MASTER);
  const d = db();
  const [periode, dimensi, opd, berlaku, catatan] = await Promise.all([repo.daftarPeriode(d), repo.daftarDimensi(d), repo.daftarOpd(d), repo.versiBerlaku(d), repo.daftarPeristiwa(d)]);
  const langkah = berlaku ? await repo.langkahVersi(d, berlaku.id) : [];
  const berjalan = periode.find((p) => p.status === "berjalan")?.tahun ?? null;
  const peta: Record<string, string[]> = {};
  for (const c of catatan) (peta[c.kunci] ??= []).push(c.tanggal);
  const peristiwa = PERISTIWA_KABUPATEN.map((def) => {
    const pakai = langkah.filter((l) => l.aturan_batas.jenis === "relatif_peristiwa" && kunciPeristiwa(l.aturan_batas.peristiwa)?.kunci === def.kunci);
    const hasil = berjalan ? pakai.map((l) => batasRelatifUntukTahun(l.aturan_batas as Extract<AturanBatas, { jenis: "relatif_peristiwa" }>, berjalan, peta)) : [];
    return {
      ...def,
      pola: undefined,
      dipakai: pakai.length,
      berlakuTahunIni: hasil.filter((h) => h.keadaan === "berlaku").length,
      tidakBerlakuTahunIni: hasil.filter((h) => h.keadaan === "tidak_berlaku").length,
      tanggal: catatan.filter((c) => c.kunci === def.kunci),
    };
  });
  return { periode, dimensi, opd, berlaku: berlaku ?? null, peristiwa, tahunBerjalan: berjalan };
}

export async function halamanDaftarKatalog() {
  await requireRole(PERAN_LIHAT_KATALOG);
  const versi = await repo.daftarVersi(db());
  return versi.map((v) => ({
    ...v,
    jumlah_langkah: Number(v.jumlah_langkah ?? 0),
    jumlah_periode: Number(v.jumlah_periode ?? 0),
    pelaksana_belum: Number(v.pelaksana_belum ?? 0),
    bolehAturPelaksana: bolehAturPelaksana(v.status, Number(v.periode_aktif ?? 0) > 0),
  }));
}

export async function halamanKatalog(versiId: string) {
  await requireRole(PERAN_LIHAT_KATALOG);
  const d = db();
  const versi = await repo.ambilVersi(d, versiId);
  if (!versi) return null;
  const [dimensi, rekap, subbab, langkahMentah, peta, opd] = await Promise.all([
    repo.daftarDimensi(d),
    repo.rekapJenisPerDimensi(d, versiId),
    repo.subbabVersi(d, versiId),
    repo.langkahVersi(d, versiId),
    repo.petaOpdLangkah(d, versiId),
    repo.daftarOpd(d),
  ]);
  const namaOpd = new Map(opd.map((o) => [o.id, o.singkatan ?? o.nama]));
  const semua = langkahMentah.map((l) => ({ ...l, opdPelaksana: (peta.get(l.id) ?? []).map((id) => namaOpd.get(id) ?? "?").sort() }));
  const perDimensi = dimensi.map((x) => {
    const baris = rekap.filter((r) => r.dimensi_no === x.no);
    const jenis = Object.fromEntries(baris.map((r) => [r.jenis_batas, Number(r.n)])) as Partial<Record<JenisBatasDb, number>>;
    const pelaksanaBelum = semua.filter((l) => l.dimensi_no === x.no && l.pelaksana === "belum_ditentukan").length;
    return { ...x, jumlah: baris.reduce((s, r) => s + Number(r.n), 0), jenis, pelaksanaBelum };
  });
  const peringatan = periksaLangkah(
    semua.map((l) => ({ dimensiNo: l.dimensi_no, noAsli: l.no_asli, batasTeks: l.batas_teks, sumberBukti: l.sumber_bukti, langkah: l.langkah })),
  );
  return {
    versi,
    bolehAturPelaksana: bolehAturPelaksana(versi.status, await repo.dipakaiPeriodeAktif(d, versiId)),
    perDimensi,
    peringatan,
    subbab,
    langkah: semua,
  };
}

/** Halaman pengaturan pelaksana satu dimensi (Sekretariat). */
export async function halamanPelaksana(versiId: string, dimensiNo: number) {
  await requireRole(PERAN_KELOLA_MASTER);
  const d = db();
  const versi = await repo.ambilVersi(d, versiId);
  if (!versi) return null;
  const [dimensi, subbab, semua, peta, opd] = await Promise.all([
    repo.daftarDimensi(d),
    repo.subbabVersi(d, versiId),
    repo.langkahVersi(d, versiId),
    repo.petaOpdLangkah(d, versiId),
    repo.daftarOpd(d),
  ]);
  const opdAktif = opd.filter((o) => o.aktif).map((o) => ({ id: o.id, nama: o.nama, singkatan: o.singkatan }));
  return {
    versi,
    bolehUbah: bolehAturPelaksana(versi.status, await repo.dipakaiPeriodeAktif(d, versiId)),
    dimensi: dimensi.map((x) => ({
      ...x,
      jumlah: semua.filter((l) => l.dimensi_no === x.no).length,
      belum: semua.filter((l) => l.dimensi_no === x.no && l.pelaksana === "belum_ditentukan").length,
    })),
    subbab: subbab.filter((s) => s.dimensi_no === dimensiNo),
    langkah: semua
      .filter((l) => l.dimensi_no === dimensiNo)
      .map((l) => {
        const u = usulanPelaksana(l.dimensi_no, l.langkah);
        const opdUsulan = u ? [...new Set(u.opd.flatMap((k) => cariOpdUsulan(k, opdAktif)))] : [];
        return {
          id: l.id, subbab_id: l.subbab_id, no_asli: l.no_asli, langkah: l.langkah, variabel: l.variabel, pelaksana: l.pelaksana, opd: peta.get(l.id) ?? [],
          usulan: u ? { pelaksana: u.pelaksana, opd: opdUsulan, dasar: u.dasar, catatan: u.catatan ?? null, opdTidakDitemukan: u.pelaksana === "opd_tertentu" && opdUsulan.length === 0 } : null,
        };
      }),
    opd: opdAktif,
  };
}

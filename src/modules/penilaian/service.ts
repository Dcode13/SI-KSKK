import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { bersihkanNama, deteksiJenis, JENIS_DIIZINKAN, tulisBerkas, UKURAN_MAKS_BERKAS } from "@/core/berkas";
import { db } from "@/core/db";
import { hariIniWita, selisihHari } from "@/core/lib/tanggal";
import { dataLangkahOpd } from "@/modules/rencana-opd";
import * as repo from "./repository";
import type { InputIsian, InputSlot, KunciRealisasi } from "./schema";
import { bisaDiubahOpd, bisaDitarik, LABEL_STATUS, type StatusRealisasi } from "./status";

export type Hasil = { ok: true; pesan?: string } | { ok: false; pesan: string };

const PERAN_OPD = ["operator", "kepala_opd"] as const;

/** Batas bawah tanggal realisasi: awal tahun sebelum tahun kerja (menangkap salah ketik tahun). */
export function tanggalTerlalu(tgl: string, tahunKerja: number, hariIni: string): string | null {
  if (selisihHari(hariIni, tgl) > 0) return "Tanggal realisasi tidak boleh melewati hari ini.";
  if (tgl < `${tahunKerja - 1}-01-01`) return `Tanggal realisasi terlalu lama (sebelum 1 Januari ${tahunKerja - 1}).`;
  return null;
}

/**
 * Memastikan pengguna OPD boleh mengisi langkah ini pada periode berjalan.
 * Mengembalikan konteks atau pesan penolakan (pesan aman ditampilkan ke pengguna).
 */
async function konteks(u: PenggunaSesi, k: KunciRealisasi) {
  if (!(PERAN_OPD as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
  const { opdIds } = cakupanAktif(u);
  if (!opdIds.includes(k.opdId)) throw new AksesDitolak();
  const data = await dataLangkahOpd([k.opdId], hariIniWita());
  if (!data) return { ok: false as const, pesan: "Tidak ada periode yang berjalan." };
  const { periode } = data;
  const susun = data.perOpd.get(k.opdId)!;
  const l = susun.langkah.find((x) => x.kunci === k.langkahId);
  if (!l) {
    if (susun.tidakBerlaku.some((x) => x.kunci === k.langkahId)) return { ok: false as const, pesan: "Langkah ini tidak berlaku pada tahun kerja berjalan." };
    return { ok: false as const, pesan: "Langkah ini bukan kewajiban perangkat daerah Anda pada periode berjalan." };
  }
  const kejadian = l.kejadian.find((x) => x.ke === k.kejadian);
  if (!kejadian) return { ok: false as const, pesan: "Kejadian langkah tidak dikenal." };
  const butir = Math.max(1, l.bukti.length);
  return {
    ok: true as const, periode, langkah: l, kejadian, butir,
    kunci: { periodeTahun: periode.tahun, opdId: k.opdId, langkahId: l.sumber === "instrumen" ? l.kunci : null, kegiatanId: l.sumber === "khusus" ? l.kunci : null, kejadian: k.kejadian },
  };
}

const label = (s: StatusRealisasi) => LABEL_STATUS[s].toLowerCase();

/** Simpan draf atau ajukan verifikasi (ST-03, ST-04, keputusan 0002). */
export async function simpanIsian(u: PenggunaSesi, input: InputIsian, klien: InfoKlien): Promise<Hasil> {
  const c = await konteks(u, input);
  if (!c.ok) return c;
  const hariIni = hariIniWita();
  if (input.tglRealisasi) {
    const salah = tanggalTerlalu(input.tglRealisasi, c.periode.tahun, hariIni);
    if (salah) return { ok: false, pesan: salah };
  }

  return db().transaction().execute(async (tx) => {
    const r = await repo.pastikanRealisasi(tx, c.kunci, u.id);
    if (!bisaDiubahOpd(r.status)) return { ok: false, pesan: `Isian sedang ${label(r.status)} dan tidak bisa diubah.` };
    await repo.ubahIsian(tx, r.id, { tgl_realisasi: input.tglRealisasi, tautan: input.tautan, keterangan: input.keterangan, diubah_oleh: u.id });

    if (!input.ajukan) {
      await repo.catatRiwayat(tx, { realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "simpan-draf" });
      return { ok: true, pesan: "Draf tersimpan." };
    }

    if (!input.tglRealisasi) return { ok: false, pesan: "Isi tanggal realisasi dulu sebelum mengajukan." };
    const n = await repo.jumlahBukti(tx, r.id);
    if (n === 0) return { ok: false, pesan: "Unggah minimal satu berkas bukti sebelum mengajukan." };
    await repo.ubahStatus(tx, r.id, "diajukan", u.id, true);
    await repo.catatRiwayat(tx, {
      realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "ajukan",
      catatan: `${n} dari ${c.butir} butir bukti, atas nama ${u.semuaPeran.find((p) => p.opdId === c.kunci.opdId)?.opdNama ?? "OPD"}`,
    });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.ajukan", entitas: "realisasi", entitasId: r.id, ip: klien.ip,
      dataBaru: { langkah: c.kunci.langkahId ?? c.kunci.kegiatanId, kejadian: c.kunci.kejadian, tgl: input.tglRealisasi, bukti: n },
    });
    return { ok: true, pesan: "Diajukan ke Sekretariat untuk diperiksa." };
  });
}

/** Unggah satu berkas untuk satu butir bukti. Mengganti berkas lama di butir yang sama. */
export async function unggahBukti(u: PenggunaSesi, input: InputSlot, berkas: { nama: string; isi: Uint8Array }, klien: InfoKlien): Promise<Hasil> {
  const c = await konteks(u, input);
  if (!c.ok) return c;
  if (input.slot > c.butir) return { ok: false, pesan: "Butir bukti tidak dikenal." };
  if (berkas.isi.byteLength === 0) return { ok: false, pesan: "Berkas kosong." };
  if (berkas.isi.byteLength > UKURAN_MAKS_BERKAS) return { ok: false, pesan: "Ukuran berkas maksimal 10 MB." };
  const nama = bersihkanNama(berkas.nama);
  const jenis = deteksiJenis(berkas.isi, nama);
  if (!jenis) {
    return { ok: false, pesan: `Jenis berkas tidak diizinkan. Gunakan ${Object.values(JENIS_DIIZINKAN).map((j) => j.label).join(", ")}.` };
  }

  // Cek status lebih dulu supaya berkas tidak ditulis ke disk untuk isian yang terkunci.
  const awal = await repo.ambilRealisasiUntukUbah(db(), c.kunci);
  if (awal && !bisaDiubahOpd(awal.status)) return { ok: false, pesan: `Isian sedang ${label(awal.status)} dan tidak bisa diubah.` };

  const tersimpan = await tulisBerkas(berkas.isi, jenis);
  return db().transaction().execute(async (tx) => {
    const r = await repo.pastikanRealisasi(tx, c.kunci, u.id);
    if (!bisaDiubahOpd(r.status)) return { ok: false, pesan: `Isian sedang ${label(r.status)} dan tidak bisa diubah.` };
    const berkasId = await repo.simpanBerkas(tx, { nama, tipe: jenis.mime, ukuran: berkas.isi.byteLength, sha256: tersimpan.sha256, lokasi: tersimpan.lokasi, olehId: u.id });
    await repo.pasangBukti(tx, r.id, input.slot, berkasId);
    await repo.catatRiwayat(tx, { realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "unggah-bukti", catatan: `Butir ${input.slot}: ${nama}` });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.unggah-bukti", entitas: "berkas", entitasId: berkasId, ip: klien.ip,
      dataBaru: { realisasi: r.id, slot: input.slot, nama, ukuran: berkas.isi.byteLength, sha256: tersimpan.sha256 },
    });
    return { ok: true, pesan: "Berkas terunggah." };
  });
}

/** Lepas berkas dari satu butir. Berkasnya tetap tersimpan untuk jejak audit. */
export async function hapusBukti(u: PenggunaSesi, input: InputSlot, klien: InfoKlien): Promise<Hasil> {
  const c = await konteks(u, input);
  if (!c.ok) return c;
  return db().transaction().execute(async (tx) => {
    const r = await repo.ambilRealisasiUntukUbah(tx, c.kunci);
    if (!r) return { ok: false, pesan: "Belum ada isian." };
    if (!bisaDiubahOpd(r.status)) return { ok: false, pesan: `Isian sedang ${label(r.status)} dan tidak bisa diubah.` };
    if (!(await repo.lepasBukti(tx, r.id, input.slot))) return { ok: false, pesan: "Butir ini belum berisi berkas." };
    await repo.catatRiwayat(tx, { realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "hapus-bukti", catatan: `Butir ${input.slot}` });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.hapus-bukti", entitas: "realisasi", entitasId: r.id, ip: klien.ip, dataLama: { slot: input.slot } });
    return { ok: true, pesan: "Berkas dilepas dari butir bukti." };
  });
}

/** Tarik kembali pengajuan selama Sekretariat belum memeriksa. */
export async function tarikPengajuan(u: PenggunaSesi, input: KunciRealisasi, klien: InfoKlien): Promise<Hasil> {
  const c = await konteks(u, input);
  if (!c.ok) return c;
  return db().transaction().execute(async (tx) => {
    const r = await repo.ambilRealisasiUntukUbah(tx, c.kunci);
    if (!r || !bisaDitarik(r.status)) return { ok: false, pesan: "Pengajuan tidak bisa ditarik: sudah diperiksa atau belum diajukan." };
    await repo.ubahStatus(tx, r.id, "draf", u.id, false);
    await repo.catatRiwayat(tx, { realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "tarik" });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.tarik", entitas: "realisasi", entitasId: r.id, ip: klien.ip });
    return { ok: true, pesan: "Pengajuan ditarik kembali menjadi draf." };
  });
}

import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import type { PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan, type JenisBatas } from "@/modules/master";
import { dataLangkahOpd, type LangkahOpd } from "@/modules/rencana-opd";
import * as repo from "./repository";
import { cekOtomatis, nilaiLangkah, skorKecepatan, usulanKetepatan, type Skor } from "./rumus";
import { CATATAN_KEMBALI_MIN, type InputPenetapan, type InputPeriksa } from "./schema";
import { LABEL_STATUS, type StatusRealisasi } from "./status";

// Pemeriksaan berkas oleh Sekretariat (M5). SK.104.V.2026 diktum KEEMPAT: tim dibantu
// Sekretariat. Aturan: ST-05 (kembalikan, catatan wajib), ST-06 (teruskan dengan usulan
// ketepatan), PN-02 (usulan awal dari kelengkapan bukti), KD-02/KD-04 (cek otomatis).

export type Hasil = { ok: true; pesan: string } | { ok: false; pesan: string };

/** Memutuskan pemeriksaan berkas (teruskan/kembalikan ke OPD). */
export const PERAN_PEMERIKSA = ["sekretariat"] as const;
/** Menetapkan nilai akhir (SK diktum KETIGA huruf C; ST-07, ST-08). */
export const PERAN_PENETAP = ["sekretaris"] as const;
/** Melihat antrean dan halaman periksa. */
export const PERAN_TIM_PERIKSA = ["sekretariat", "sekretaris"] as const;

function pastikanPeran(u: PenggunaSesi, peran: readonly string[]) {
  if (!peran.includes(u.peranAktif)) throw new AksesDitolak();
}
const pastikanPemeriksa = (u: PenggunaSesi) => pastikanPeran(u, PERAN_PEMERIKSA);

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

type DataLangkah = NonNullable<Awaited<ReturnType<typeof dataLangkahOpd>>>;

/**
 * Tampilan langkah untuk satu isian, dari daftar langkah OPD (katalog + rencana aksi disahkan).
 * Bila langkah tidak lagi ada di daftar (mis. pelaksana diubah), dipakai data katalog apa adanya.
 */
function langkahIsian(data: DataLangkah, opdId: string, kunci: string): LangkahOpd | null {
  const s = data.perOpd.get(opdId);
  const l = s?.langkah.find((x) => x.kunci === kunci) ?? s?.tidakBerlaku.find((x) => x.kunci === kunci);
  if (l) return l;
  const k = data.katalog.langkah.find((x) => x.id === kunci);
  if (!k) return null;
  return {
    kunci, sumber: "instrumen", dinilai: true, dimensiNo: k.dimensi_no,
    grup: { kunci: "", kode: null, judul: "", jenis: "instrumen" }, urutan: 0, kode: k.no_asli, langkah: k.langkah, variabel: k.variabel,
    bukti: [], targetKetepatan: k.target_ketepatan, batasTeks: k.batas_teks, jenisBatas: k.jenis_batas as JenisBatas,
    pelaksana: k.pelaksana, status: { nada: "menunggu", label: "", tanggal: [] }, kejadian: [],
  };
}

function kejadianIsian(l: LangkahOpd | null, ke: number) {
  const x = l?.kejadian.find((k) => k.ke === ke);
  return { batas: x?.batas ?? null, label: x?.label ?? null };
}

/** Status yang bisa dipilih di antrean, berurutan. */
export const SARING_STATUS = ["diajukan", "diperiksa", "dikembalikan", "terverifikasi"] as const satisfies readonly StatusRealisasi[];

/** Antrean pemeriksaan periode berjalan: semua isian selain draf. */
export async function dataAntrean(u: PenggunaSesi, hariIni: string) {
  pastikanPeran(u, PERAN_TIM_PERIKSA);
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { periode: null } as const;
  const baris = await repo.antreanPemeriksaan(db(), periode.tahun);
  const data = (await dataLangkahOpd([...new Set(baris.map((r) => r.opd_id))], hariIni))!;
  const isian = baris.map((r) => {
    const l = langkahIsian(data, r.opd_id, (r.langkah_id ?? r.kegiatan_id)!);
    const { batas, label } = kejadianIsian(l, r.kejadian);
    const butir = Math.max(1, l?.bukti.length ?? 0);
    const bukti = Number(r.jumlah_bukti ?? 0);
    const kec = r.tgl_realisasi ? skorKecepatan(batas, r.tgl_realisasi) : null;
    return {
      id: r.id,
      status: r.status as StatusRealisasi,
      opdId: r.opd_id,
      opd: r.opd_singkatan || r.opd_nama,
      opdNama: r.opd_nama,
      dimensi: l?.dimensiNo ?? 0,
      no: l?.kode ?? null,
      langkah: l?.langkah ?? "(langkah tidak ditemukan)",
      khususOpd: l?.sumber === "khusus",
      kejadianLabel: label,
      tglRealisasi: r.tgl_realisasi,
      batas,
      kecepatan: kec?.skor ?? null,
      bukti,
      butir,
      usulanSistem: usulanKetepatan(bukti, butir),
      usulan: r.usulan_ketepatan,
      ulang: r.status === "diajukan" && r.catatan_kembali !== null,
      dikembalikanSekretaris: r.status === "diajukan" && r.catatan_sekretaris !== null,
      nilai: r.nilai_langkah === null ? null : Number(r.nilai_langkah),
      ketepatanAkhir: r.ketepatan_akhir,
      dinilai: r.dinilai ?? l?.dinilai ?? true,
      peringatan: r.tgl_realisasi ? cekOtomatis({ tglRealisasi: r.tgl_realisasi, batas, butir, terunggah: bukti, hariIni }).length : 0,
      diajukanPada: r.diajukan_pada ? formatWaktu(r.diajukan_pada) : null,
      diajukanOleh: r.diajukan_oleh_nama,
    };
  });
  const jumlah = Object.fromEntries(SARING_STATUS.map((s) => [s, isian.filter((x) => x.status === s).length])) as Record<(typeof SARING_STATUS)[number], number>;
  return { periode, isian, jumlah } as const;
}

/** Satu isian untuk halaman periksa, atau null (tidak ada / bukan periode berjalan). */
export async function dataPeriksa(u: PenggunaSesi, id: string, hariIni: string) {
  pastikanPeran(u, PERAN_TIM_PERIKSA);
  const periode = await dataPeriodeBerjalan();
  if (!periode) return null;
  const r = await repo.realisasiUntukPeriksa(db(), id);
  if (!r || r.periode_tahun !== periode.tahun || r.status === "draf") return null;
  const [bukti, riwayat, data, antrean] = await Promise.all([
    repo.buktiRealisasi(db(), id),
    repo.riwayatRealisasi(db(), id),
    dataLangkahOpd([r.opd_id], hariIni),
    repo.antreanPemeriksaan(db(), periode.tahun),
  ]);
  const l = langkahIsian(data!, r.opd_id, (r.langkah_id ?? r.kegiatan_id)!);
  const { batas, label } = kejadianIsian(l, r.kejadian);
  const butir = l?.bukti.length ? l.bukti : ["Bukti dokumen"];
  const kec = r.tgl_realisasi ? skorKecepatan(batas, r.tgl_realisasi) : null;
  const berikutnya = {
    diajukan: antrean.find((x) => x.status === "diajukan" && x.id !== id)?.id ?? null,
    diperiksa: antrean.find((x) => x.status === "diperiksa" && x.id !== id)?.id ?? null,
  };
  const dimNo = l?.dimensiNo ?? 0;
  return {
    periode,
    id: r.id,
    status: r.status as StatusRealisasi,
    opdId: r.opd_id,
    kunci: (r.langkah_id ?? r.kegiatan_id)!,
    opdNama: r.opd_nama,
    dimensi: { no: dimNo, nama: data!.katalog.dimensi.find((d) => d.no === dimNo)?.nama ?? "" },
    subbab: l?.grup.judul ? `${l.grup.kode ? `${l.grup.kode} ` : ""}${l.grup.judul}` : null,
    langkah: {
      no: l?.kode ?? null, nama: l?.langkah ?? "(langkah tidak ditemukan)", variabel: l?.variabel ?? null, batasTeks: l?.batasTeks ?? null,
      target: l?.targetKetepatan ?? null, jenisBatas: l?.jenisBatas ?? null, sumber: l?.sumber ?? "instrumen",
    },
    kejadianLabel: label,
    batas,
    tglRealisasi: r.tgl_realisasi,
    tautan: r.tautan,
    keterangan: r.keterangan,
    kecepatan: kec,
    butir: butir.map((nama: string, i: number) => {
      const b = bukti.find((x) => x.slot === i + 1);
      return { no: i + 1, nama, berkas: b ? { id: b.berkas_id, nama: b.nama_asli, tipe: b.tipe, ukuran: b.ukuran } : null };
    }),
    usulanSistem: usulanKetepatan(bukti.length, butir.length),
    usulan: r.usulan_ketepatan,
    catatanPeriksa: r.catatan_periksa,
    catatanKembali: r.catatan_kembali,
    catatanSekretaris: r.catatan_sekretaris,
    penetapan: r.status === "terverifikasi"
      ? {
          skorKecepatan: r.skor_kecepatan, ketepatan: r.ketepatan_akhir, nilai: r.nilai_langkah === null ? null : Number(r.nilai_langkah),
          dinilai: r.dinilai ?? true, catatan: r.catatan_penetapan,
          pada: r.ditetapkan_pada ? formatWaktu(r.ditetapkan_pada) : null, oleh: r.ditetapkan_oleh_nama,
        }
      : null,
    dinilai: l?.dinilai ?? true,
    peringatan: r.tgl_realisasi ? cekOtomatis({ tglRealisasi: r.tgl_realisasi, batas, butir: butir.length, terunggah: bukti.length, hariIni }) : [],
    diajukanPada: r.diajukan_pada ? formatWaktu(r.diajukan_pada) : null,
    diajukanOleh: r.diajukan_oleh_nama,
    diperiksaPada: r.diperiksa_pada ? formatWaktu(r.diperiksa_pada) : null,
    diperiksaOleh: r.diperiksa_oleh_nama,
    riwayat: riwayat.map((h) => ({ waktu: formatWaktu(h.waktu), aksi: h.aksi, catatan: h.catatan, nama: h.nama, peran: h.peran })),
    berikutnya,
  };
}

/**
 * Keputusan Sekretariat atas satu isian berstatus `diajukan`:
 * - teruskan: simpan usulan ketepatan dan catatan, status `diperiksa` (ST-06).
 *   Catatan wajib bila usulan di bawah 100, supaya Sekretaris tahu alasannya.
 * - kembalikan: catatan wajib, status `dikembalikan`, OPD bisa memperbaiki (ST-05).
 */
export async function periksaIsian(u: PenggunaSesi, input: InputPeriksa, klien: InfoKlien): Promise<Hasil> {
  pastikanPemeriksa(u);
  if (input.keputusan === "kembalikan" && input.catatan.trim().length < CATATAN_KEMBALI_MIN) {
    return { ok: false, pesan: `Tulis catatan pengembalian minimal ${CATATAN_KEMBALI_MIN} karakter, supaya OPD tahu apa yang harus diperbaiki.` };
  }
  if (input.keputusan === "teruskan" && input.ketepatan < 100 && !input.catatan) {
    return { ok: false, pesan: "Usulan ketepatan di bawah 100: tulis catatan alasannya untuk Sekretaris." };
  }
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { ok: false, pesan: "Tidak ada periode yang berjalan." };

  return db().transaction().execute(async (tx) => {
    const r = await repo.kunciRealisasi(tx, input.realisasiId);
    if (!r || r.periode_tahun !== periode.tahun) return { ok: false, pesan: "Isian tidak ditemukan pada periode berjalan." };
    if (r.status !== "diajukan") {
      return { ok: false, pesan: `Isian ini sudah berstatus "${LABEL_STATUS[r.status as StatusRealisasi].toLowerCase()}", tidak lagi menunggu pemeriksaan.` };
    }

    if (input.keputusan === "teruskan") {
      await repo.teruskanKeSekretaris(tx, r.id, { ketepatan: input.ketepatan, catatan: input.catatan, olehId: u.id });
      await repo.catatRiwayat(tx, {
        realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "teruskan",
        catatan: `Usulan ketepatan ${input.ketepatan}${input.catatan ? `: ${input.catatan}` : ""}`,
      });
      await catatAudit(tx, {
        penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.teruskan", entitas: "realisasi", entitasId: r.id, ip: klien.ip,
        dataLama: { status: r.status }, dataBaru: { status: "diperiksa", usulan: input.ketepatan, catatan: input.catatan },
      });
      return { ok: true, pesan: `Diteruskan ke Sekretaris Tim dengan usulan ketepatan ${input.ketepatan}.` };
    }

    await repo.kembalikanKeOpd(tx, r.id, { catatan: input.catatan, olehId: u.id });
    await repo.catatRiwayat(tx, { realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "kembalikan", catatan: input.catatan });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.kembalikan", entitas: "realisasi", entitasId: r.id, ip: klien.ip,
      dataLama: { status: r.status }, dataBaru: { status: "dikembalikan", catatan: input.catatan },
    });
    return { ok: true, pesan: "Dikembalikan ke perangkat daerah untuk diperbaiki." };
  });
}

/**
 * Keputusan Sekretaris atas isian berstatus `diperiksa`:
 * - tetapkan: ketepatan akhir (boleh berbeda dari usulan Sekretariat, dengan alasan), kecepatan
 *   dihitung dari tanggal realisasi, nilai langkah = (kecepatan + ketepatan) / 2; status final
 *   `terverifikasi` (ST-08, PN-03, PN-04). Kegiatan khusus OPD ditandai tidak dinilai (0004).
 * - kembalikan: ke antrean Sekretariat dengan catatan wajib (ST-07).
 */
export async function tetapkanIsian(u: PenggunaSesi, input: InputPenetapan, klien: InfoKlien): Promise<Hasil> {
  pastikanPeran(u, PERAN_PENETAP);
  if (input.keputusan === "kembalikan" && input.catatan.trim().length < CATATAN_KEMBALI_MIN) {
    return { ok: false, pesan: `Tulis catatan untuk Sekretariat minimal ${CATATAN_KEMBALI_MIN} karakter.` };
  }
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { ok: false, pesan: "Tidak ada periode yang berjalan." };

  return db().transaction().execute(async (tx) => {
    const r = await repo.kunciRealisasi(tx, input.realisasiId);
    if (!r || r.periode_tahun !== periode.tahun) return { ok: false, pesan: "Isian tidak ditemukan pada periode berjalan." };
    if (r.status !== "diperiksa") {
      return { ok: false, pesan: `Isian ini berstatus "${LABEL_STATUS[r.status as StatusRealisasi].toLowerCase()}", tidak sedang menunggu penetapan.` };
    }

    if (input.keputusan === "kembalikan") {
      await repo.kembalikanKeSekretariat(tx, r.id, { catatan: input.catatan, olehId: u.id });
      await repo.catatRiwayat(tx, { realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "kembalikan-sekretariat", catatan: input.catatan });
      await catatAudit(tx, {
        penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.kembalikan-sekretariat", entitas: "realisasi", entitasId: r.id, ip: klien.ip,
        dataLama: { status: r.status }, dataBaru: { status: "diajukan", catatan: input.catatan },
      });
      return { ok: true, pesan: "Dikembalikan ke Sekretariat untuk diperiksa ulang." };
    }

    if (input.ketepatan !== r.usulan_ketepatan && !input.catatan) {
      return { ok: false, pesan: `Ketepatan akhir ${input.ketepatan} berbeda dari usulan Sekretariat (${r.usulan_ketepatan}): tulis alasannya.` };
    }
    const data = (await dataLangkahOpd([r.opd_id], hariIniWita()))!;
    const l = langkahIsian(data, r.opd_id, (r.langkah_id ?? r.kegiatan_id)!);
    const { batas } = kejadianIsian(l, r.kejadian);
    const kec = r.tgl_realisasi ? (skorKecepatan(batas, r.tgl_realisasi)?.skor ?? null) : null;
    const nilai = nilaiLangkah(kec, input.ketepatan as Skor);
    const dinilai = l?.dinilai ?? true;
    await repo.tetapkanNilai(tx, r.id, { skorKecepatan: kec, ketepatan: input.ketepatan, nilai, dinilai, catatan: input.catatan, olehId: u.id });
    await repo.catatRiwayat(tx, {
      realisasiId: r.id, penggunaId: u.id, peran: u.peranAktif, aksi: "tetapkan",
      catatan: `Kecepatan ${kec ?? "–"} · ketepatan ${input.ketepatan} · nilai ${nilai}${dinilai ? "" : " (pemantauan, tidak masuk nilai KSKK)"}${input.catatan ? `: ${input.catatan}` : ""}`,
    });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "penilaian.tetapkan", entitas: "realisasi", entitasId: r.id, ip: klien.ip,
      dataLama: { status: r.status, usulan: r.usulan_ketepatan }, dataBaru: { status: "terverifikasi", kecepatan: kec, ketepatan: input.ketepatan, nilai, dinilai },
    });
    return { ok: true, pesan: `Nilai ditetapkan: ${nilai}${dinilai ? "" : " (pemantauan, tidak masuk nilai KSKK)"}.` };
  });
}

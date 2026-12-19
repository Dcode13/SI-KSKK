import "server-only";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import { selisihHari } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan } from "@/modules/master";
import { dataRealisasiOpd, hitungNilaiOpd, langkahNilaiDari, type RealisasiTampil } from "@/modules/penilaian";
import { dataLangkahOpd } from "@/modules/rencana-opd";
import { drafMasalah, NILAI_DIMENSI_RENDAH, sebabBermasalah, type Sebab, type StatusMasalah } from "./aturan";
import * as repo from "./repository";
import { pembacaCatatan } from "./catatan";
import { bacaAsal } from "./schema";

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const rata = (xs: readonly number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : null);

/** Dimensi yang dibuka: yang diminta bila ada di cakupan, selain itu dimensi pertama (HK-02). */
function dimensiAktif(u: PenggunaSesi, diminta: number | null): { dimensi: number[]; no: number } {
  const { dimensi } = cakupanAktif(u);
  if (u.peranAktif !== "koordinator" || dimensi.length === 0) throw new AksesDitolak();
  return { dimensi, no: diminta && dimensi.includes(diminta) ? diminta : dimensi[0]! };
}

// ---------- rekomendasi (juga untuk halaman OPD dan pemeriksa) ----------

export interface RekomendasiTampil { id: string; isi: string; waktu: string; nama: string }

/** Rekomendasi koordinator satu OPD per langkah. Tanpa cek peran: pemanggil wajib sudah memeriksa hak atas OPD itu. */
export async function dataRekomendasiOpd(tahun: number, opdId: string): Promise<Map<string, RekomendasiTampil[]>> {
  const m = new Map<string, RekomendasiTampil[]>();
  for (const r of await repo.rekomendasi(db(), tahun, [opdId])) {
    if (!r.kunci) continue;
    m.set(r.kunci, [...(m.get(r.kunci) ?? []), { id: r.id, isi: r.isi, waktu: formatWaktu(r.dibuat_pada), nama: r.nama }]);
  }
  return m;
}

// ---------- pantauan ----------

export interface IsianPantau {
  alamat: string;
  opdId: string;
  opdNama: string;
  opdSingkat: string;
  kunci: string;
  kode: string | null;
  langkah: string;
  kejadianLabel: string | null;
  khusus: boolean;
  batas: string | null;
  batasTeks: string | null;
  target: string | null;
  bukti: string[];
  isian: RealisasiTampil | null;
  sebab: Sebab[];
  rekomendasi: RekomendasiTampil[];
  /** Masalah yang belum selesai di register untuk isian ini. */
  masalahId: string | null;
}

export async function dataPantauan(u: PenggunaSesi, diminta: { dimensi: number | null; opd: string | null; buka: string | null }, hariIni: string) {
  const { dimensi: cakupan, no } = dimensiAktif(u, diminta.dimensi);
  const opd = await repo.daftarOpd(db());
  const ids = opd.map((o) => o.id);
  const data = await dataLangkahOpd(ids, hariIni);
  if (!data) return { periode: null } as const;
  const { periode, katalog } = data;
  const [isian, rek, masalah] = await Promise.all([
    dataRealisasiOpd(periode.tahun, ids), repo.rekomendasi(db(), periode.tahun, ids, no), repo.daftarMasalah(db(), periode.tahun, no),
  ]);

  const semua: IsianPantau[] = [];
  const perOpd = opd.flatMap((o) => {
    const langkah = data.perOpd.get(o.id)!.langkah.filter((l) => l.dimensiNo === no);
    if (!langkah.length) return [];
    const milik: IsianPantau[] = langkah.flatMap((l) =>
      l.kejadian.map((x) => {
        const i = isian.get(`${o.id}:${l.kunci}:${x.ke}`) ?? null;
        return {
          alamat: `${o.id}:${l.kunci}:${x.ke}`, opdId: o.id, opdNama: o.nama, opdSingkat: o.singkatan || o.nama, kunci: l.kunci, kode: l.kode, langkah: l.langkah,
          kejadianLabel: x.label, khusus: l.sumber === "khusus", batas: x.batas, batasTeks: l.batasTeks, target: l.targetKetepatan, bukti: l.bukti, isian: i,
          sebab: sebabBermasalah({ status: i?.status ?? null, batas: x.batas, nilai: i?.hasil?.nilai ?? null, dinilai: l.dinilai }, hariIni),
          rekomendasi: rek.filter((r) => r.opd_id === o.id && r.kunci === l.kunci).map((r) => ({ id: r.id, isi: r.isi, waktu: formatWaktu(r.dibuat_pada), nama: r.nama })),
          masalahId: masalah.find((m) => m.status !== "selesai" && m.asal_opd_id === o.id && (m.asal_langkah_id ?? m.asal_kegiatan_id) === l.kunci && m.asal_kejadian === x.ke)?.id ?? null,
        };
      }),
    );
    semua.push(...milik);
    const hasil = hitungNilaiOpd(langkahNilaiDari(langkah, isian, o.id), hariIni).dimensi[0];
    const nilai = hasil?.rata ?? null;
    return [{
      id: o.id, nama: o.nama, capaian: hasil?.capaian ?? 0, nilai, kategori: hasil?.kategori ?? null, rendah: nilai !== null && nilai < NILAI_DIMENSI_RENDAH,
      jumlah: milik.length,
      terverifikasi: milik.filter((x) => x.isian?.status === "terverifikasi").length,
      diproses: milik.filter((x) => x.isian?.status === "diajukan" || x.isian?.status === "diperiksa").length,
      bermasalah: milik.filter((x) => x.sebab.length > 0).length,
    }];
  });
  // Yang paling perlu perhatian di atas: OPD dengan langkah bermasalah terbanyak, lalu nilai terendah.
  perOpd.sort((a, b) => b.bermasalah - a.bermasalah || (a.nilai ?? 101) - (b.nilai ?? 101) || a.nama.localeCompare(b.nama));

  const bermasalah = semua.filter((x) => x.sebab.length > 0);
  // KO-03: langkah yang paling banyak bermasalah (lintas OPD).
  const hitung = new Map<string, { kode: string | null; langkah: string; jumlah: number }>();
  for (const x of bermasalah) {
    const h = hitung.get(x.kunci) ?? { kode: x.kode, langkah: x.langkah, jumlah: 0 };
    h.jumlah++;
    hitung.set(x.kunci, h);
  }
  const opdPilih = diminta.opd ? perOpd.find((o) => o.id === diminta.opd) ?? null : null;
  const urut = (a: IsianPantau, b: IsianPantau) => Number(b.sebab.length > 0) - Number(a.sebab.length > 0) || (a.batas ?? "9999").localeCompare(b.batas ?? "9999");
  const buka = diminta.buka ? semua.find((x) => x.alamat === diminta.buka) ?? null : null;
  const nilaiDimensi = rata(perOpd.flatMap((o) => (o.nilai === null ? [] : [o.nilai])));
  return {
    periode,
    hariIni,
    cakupan: cakupan.map((n) => ({ no: n, nama: katalog.dimensi.find((d) => d.no === n)?.nama ?? "" })),
    dimensi: { no, nama: katalog.dimensi.find((d) => d.no === no)?.nama ?? "" },
    capaianDimensi: rata(perOpd.map((o) => o.capaian)) ?? 0,
    nilaiDimensi,
    perOpd,
    opdPilih,
    /** Satu OPD dipilih: semua langkahnya. Tanpa pilihan: hanya yang bermasalah dari semua OPD. */
    tampil: (opdPilih ? semua.filter((x) => x.opdId === opdPilih.id) : bermasalah).sort(urut),
    buka,
    /** Siapa yang sudah membaca tiap rekomendasi pada langkah yang dibuka. */
    pembaca: buka ? await Promise.all(buka.rekomendasi.map(async (r) => ({ rekomendasi: r, pembaca: await pembacaCatatan("rekomendasi", r.id, 1, [buka.opdId]) }))) : [],
    terbanyak: [...hitung.values()].sort((a, b) => b.jumlah - a.jumlah).slice(0, 5),
    jumlah: {
      bermasalah: bermasalah.length,
      lewat: bermasalah.filter((x) => x.sebab.includes("lewat")).length,
      dikembalikan: bermasalah.filter((x) => x.sebab.includes("dikembalikan")).length,
      nilaiRendah: bermasalah.filter((x) => x.sebab.includes("nilai_rendah")).length,
      masalahTerbuka: masalah.filter((m) => m.status !== "selesai").length,
    },
  } as const;
}

// ---------- register masalah ----------

export async function dataRegister(u: PenggunaSesi, diminta: { dimensi: number | null; buka: string | null; asal: string | null }, hariIni: string) {
  const { dimensi: cakupan, no } = dimensiAktif(u, diminta.dimensi);
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { periode: null } as const;
  const asal = bacaAsal(diminta.asal);
  const [opd, baris, pantau] = await Promise.all([
    repo.daftarOpd(db()), repo.daftarMasalah(db(), periode.tahun, no),
    // Isian awal dari langkah bermasalah (KO-05).
    asal ? dataPantauan(u, { dimensi: no, opd: null, buka: diminta.asal }, hariIni) : null,
  ]);
  const terkait = await repo.opdMasalah(db(), baris.map((m) => m.id));
  const masalah = baris.map((m) => ({
    id: m.id, versi: m.versi, tahun: m.periode_tahun, judul: m.judul, penyebab: m.penyebab, tindakLanjut: m.tindak_lanjut, penanggungJawab: m.penanggung_jawab, tenggat: m.tenggat,
    lintasSektor: m.lintas_sektor, status: m.status as StatusMasalah, hasil: m.hasil, dibuatOleh: m.dibuat_oleh_nama, dibuatPada: formatWaktu(m.dibuat_pada),
    selesaiPada: m.selesai_pada ? formatWaktu(m.selesai_pada) : null,
    lewatTenggat: m.status !== "selesai" && m.tenggat !== null && selisihHari(m.tenggat, hariIni) > 0,
    asal: m.asal_opd_id ? `${m.asal_opd_id}:${m.asal_langkah_id ?? m.asal_kegiatan_id}:${m.asal_kejadian}` : null,
    opd: terkait.filter((t) => t.masalah_id === m.id).map((t) => ({ id: t.id, nama: t.nama, singkat: t.singkatan || t.nama })),
  }));
  const dibuka = diminta.buka ? masalah.find((m) => m.id === diminta.buka) ?? null : null;
  const riwayat = dibuka ? (await repo.riwayatMasalah(db(), dibuka.id)).map((h) => ({ waktu: formatWaktu(h.waktu), aksi: h.aksi, catatan: h.catatan, nama: h.nama })) : [];
  const x = pantau?.periode ? pantau.buka : null;
  return {
    periode,
    cakupan,
    dimensi: no,
    opd: opd.map((o) => ({ id: o.id, nama: o.nama })),
    masalah,
    dibuka,
    pembaca: dibuka ? await pembacaCatatan("masalah", dibuka.id, dibuka.versi, dibuka.opd.map((o) => o.id)) : [],
    riwayat,
    awal: x
      ? {
          asal: x.alamat, opdId: x.opdId, sudahAda: x.masalahId,
          ...drafMasalah({ ...x, batas: x.batas, nilai: x.isian?.hasil?.nilai ?? null, catatanKembali: x.isian?.catatanKembali ?? null }),
        }
      : null,
    jumlah: {
      terbuka: masalah.filter((m) => m.status === "terbuka").length,
      dalam_penanganan: masalah.filter((m) => m.status === "dalam_penanganan").length,
      selesai: masalah.filter((m) => m.status === "selesai").length,
      lewatTenggat: masalah.filter((m) => m.lewatTenggat).length,
    },
  } as const;
}

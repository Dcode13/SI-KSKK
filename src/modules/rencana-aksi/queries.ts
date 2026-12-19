import "server-only";
import { cakupanAktif } from "@/core/auth/peran";
import { requireRole } from "@/core/auth/saat-ini";
import { hariIniWita } from "@/core/lib/tanggal";
import { statusTanggal } from "@/modules/master";
import { dataRealisasiOpd } from "@/modules/penilaian";
import { dataLangkahOpd, dataRencanaKerja, kunciGrupKhusus, type LangkahOpd } from "@/modules/rencana-opd";
import { PERAN_OPD, type KejadianTampil } from "./ringkas";

export type LangkahTampil = Omit<LangkahOpd, "kejadian"> & { kejadian: KejadianTampil[] };

export interface GrupTampil {
  kunci: string;
  dimensiNo: number;
  kode: string | null;
  judul: string;
  jenis: "instrumen" | "khusus";
}

/**
 * Rencana aksi OPD peran aktif (keputusan 0003): langkah Instrumen yang berlaku sebagai kerangka,
 * ditambah kegiatan khusus OPD yang sudah disahkan, beserta isian realisasi, rincian tahapan,
 * dan usulan kegiatan khusus yang belum disahkan. Akun dengan beberapa OPD memakai OPD pertama.
 */
export async function halamanRencanaAksi() {
  const u = await requireRole(PERAN_OPD);
  const { opdIds } = cakupanAktif(u);
  const opdId = opdIds[0] ?? null;
  const opdNama = u.semuaPeran.find((c) => c.peran === u.peranAktif && c.opdId === opdId)?.opdNama ?? null;
  const hariIni = hariIniWita();
  const data = opdId ? await dataLangkahOpd([opdId], hariIni) : null;
  if (!data || !opdId) return { opdNama, hariIni, periode: null } as const;
  const { periode, katalog } = data;
  const susun = data.perOpd.get(opdId)!;

  const [isian, kerja] = await Promise.all([dataRealisasiOpd(periode.tahun, [opdId]), dataRencanaKerja(periode.tahun, opdId)]);
  const langkah: LangkahTampil[] = susun.langkah.map((l) => ({
    ...l,
    kejadian: l.kejadian.map((x) => {
      const st = x.batas ? statusTanggal(x.batas, hariIni) : { nada: l.status.nada, label: l.status.label };
      return { ...x, nada: st.nada, labelBatas: st.label, isian: isian.get(`${opdId}:${l.kunci}:${x.ke}`) ?? null };
    }),
  }));
  const tidakBerlaku = susun.tidakBerlaku.map((l) => ({ dimensi: l.dimensiNo, no: l.kode, langkah: l.langkah, alasan: l.status.label }));
  const usulan = kerja.kegiatan.filter((k) => k.status !== "disahkan");

  const perDimensi = katalog.dimensi
    .map((d) => ({
      ...d,
      jumlah: langkah.filter((l) => l.dimensiNo === d.no).length,
      usulan: usulan.filter((k) => k.dimensi_no === d.no).length,
    }))
    .filter((d) => d.jumlah > 0 || d.usulan > 0);

  // Bagian per dimensi: subbab Instrumen berurutan, lalu satu bagian "Kegiatan khusus OPD".
  const grup: GrupTampil[] = [];
  for (const l of langkah) if (l.sumber === "instrumen" && !grup.some((g) => g.kunci === l.grup.kunci)) grup.push({ ...l.grup, dimensiNo: l.dimensiNo });
  for (const d of perDimensi) grup.push({ kunci: kunciGrupKhusus(d.no), dimensiNo: d.no, kode: null, judul: "Kegiatan khusus OPD (pemantauan)", jenis: "khusus" });

  return {
    opdId,
    opdNama,
    hariIni,
    periode,
    dimensi: katalog.dimensi.map((d) => ({ no: d.no, nama: d.nama })),
    perDimensi,
    grup,
    langkah,
    usulan,
    rincian: kerja.rincianPerLangkah,
    tidakBerlaku,
    pelaksanaBelumDitetapkan: langkah.some((l) => l.pelaksana === "belum_ditentukan"),
  } as const;
}

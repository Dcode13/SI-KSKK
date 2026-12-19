import "server-only";
import { db } from "@/core/db";
import { dataKatalog, dataPeriodeBerjalan, dataPeristiwa } from "@/modules/master";
import * as repo from "./repository";
import { susunLangkahOpd, type HasilSusun } from "./susun";
import type { IsiTemplat } from "./templat";

// Data untuk modul lain. Tanpa cek peran: pemanggil wajib sudah memanggil requireRole.

/**
 * Daftar langkah KSKK periode berjalan per OPD: langkah Instrumen yang berlaku ditambah kegiatan
 * khusus yang sudah disahkan (keputusan 0003). Null bila tidak ada periode berjalan.
 */
export async function dataLangkahOpd(opdIds: readonly string[], hariIni: string) {
  const periode = await dataPeriodeBerjalan();
  if (!periode) return null;
  const [katalog, peristiwa, kegiatan, rincian] = await Promise.all([
    dataKatalog(periode.versi_id), dataPeristiwa(), repo.kegiatanOpd(db(), periode.tahun, opdIds, true), repo.rincianOpd(db(), periode.tahun, opdIds),
  ]);
  const perOpd = new Map<string, HasilSusun>();
  for (const opdId of opdIds) {
    perOpd.set(opdId, susunLangkahOpd({
      katalog, kegiatan: kegiatan.filter((k) => k.opd_id === opdId), rincian: rincian.filter((x) => x.opd_id === opdId), opdId, tahun: periode.tahun, hariIni, peristiwa,
    }));
  }
  return { periode, katalog, perOpd };
}

export interface RincianTampil {
  id: string;
  kode: string | null;
  uraian: string;
  variabel: string | null;
  sumberBukti: string | null;
  tanggal: string | null;
  target: string | null;
}

/** Semua kegiatan khusus (semua status) dan rincian tahapan satu OPD, untuk halaman OPD. */
export async function dataRencanaKerja(tahun: number, opdId: string) {
  const [kegiatan, rincian] = await Promise.all([repo.kegiatanOpd(db(), tahun, [opdId]), repo.rincianOpd(db(), tahun, [opdId])]);
  const rincianPerLangkah = new Map<string, RincianTampil[]>();
  for (const r of rincian) {
    const daftar = rincianPerLangkah.get(r.langkah_id) ?? [];
    daftar.push({ id: r.id, kode: r.kode, uraian: r.uraian, variabel: r.variabel, sumberBukti: r.sumber_bukti, tanggal: r.tanggal, target: r.target_ketepatan });
    rincianPerLangkah.set(r.langkah_id, daftar);
  }
  return { kegiatan, rincianPerLangkah };
}

/** Isi templat Excel satu OPD: langkah Instrumen berikut rinciannya dan kegiatan khusus, per dimensi. */
export async function dataTemplat(opdId: string, opdNama: string, hariIni: string): Promise<IsiTemplat | null> {
  const data = await dataLangkahOpd([opdId], hariIni);
  if (!data) return null;
  const { periode, katalog } = data;
  const susun = data.perOpd.get(opdId)!;
  const kerja = await dataRencanaKerja(periode.tahun, opdId);
  const dimensi = katalog.dimensi
    .map((d) => ({
      no: d.no,
      nama: d.nama,
      langkah: susun.langkah
        .filter((l) => l.sumber === "instrumen" && l.dimensiNo === d.no)
        .map((l) => ({
          id: l.kunci, kode: l.kode, langkah: l.langkah, variabel: l.variabel, sumberBukti: katalog.langkah.find((k) => k.id === l.kunci)?.sumber_bukti ?? null,
          batas: l.kejadian.length === 1 ? l.kejadian[0]!.batas : null,
          batasTeks: l.kejadian.length > 1 ? `${l.kejadian.length} periode: ${l.status.label}` : (l.batasTeks ?? l.status.label),
          target: l.targetKetepatan,
          rincian: (kerja.rincianPerLangkah.get(l.kunci) ?? []).map((r) => ({ kode: r.kode, uraian: r.uraian, variabel: r.variabel, sumberBukti: r.sumberBukti, tanggal: r.tanggal, target: r.target })),
        })),
      kegiatan: kerja.kegiatan
        .filter((k) => k.dimensi_no === d.no)
        .map((k) => ({ id: k.id, kode: k.kode, langkah: k.langkah, variabel: k.variabel, sumberBukti: k.sumber_bukti, batas: k.batas, target: k.target_ketepatan, status: k.status })),
    }))
    .filter((d) => d.langkah.length || d.kegiatan.length);
  return { opdId, opdNama, tahun: periode.tahun, dibuat: hariIni, dimensi };
}

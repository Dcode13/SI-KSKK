import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan } from "@/modules/master";
import { dataLangkahOpd } from "@/modules/rencana-opd";
import { bolehPindah, LABEL_MASALAH, type StatusMasalah } from "./aturan";
import * as repo from "./repository";
import { bacaAsal, type InputMasalah, type InputRekomendasi, type InputStatusMasalah } from "./schema";

// Tugas Koordinator dimensi (SK diktum KETIGA huruf D). HK-02: hanya dimensi cakupannya.

export const PERAN_KOORDINATOR = ["koordinator"] as const;

export function pastikanDimensi(u: PenggunaSesi, dimensi: number): void {
  if (u.peranAktif !== "koordinator" || !cakupanAktif(u).dimensi.includes(dimensi)) throw new AksesDitolak();
}

export type Hasil = { ok: true; pesan: string; id: string } | { ok: false; pesan: string; kolom?: string };
const gagal = (pesan: string, kolom?: string): Hasil => ({ ok: false, pesan, kolom });
const TANPA_PERIODE = "Tidak ada periode yang berjalan.";
const TIDAK_ADA = "Masalah tidak ditemukan.";

/** Langkah yang wajib bagi OPD pada periode berjalan (Instrumen atau kegiatan khusus disahkan), atau null. */
async function cariLangkah(opdId: string, kunci: string) {
  if (!(await repo.opdSah(db(), [opdId]))) return null;
  const data = await dataLangkahOpd([opdId], hariIniWita());
  const l = data?.perOpd.get(opdId)?.langkah.find((x) => x.kunci === kunci);
  return data && l ? { l, tahun: data.periode.tahun } : null;
}
const kolomLangkah = (l: { kunci: string; sumber: "instrumen" | "khusus" }) =>
  l.sumber === "khusus" ? { langkah: null, kegiatan: l.kunci } : { langkah: l.kunci, kegiatan: null };

/** KO-02: rekomendasi per langkah, kapan saja, tersimpan sebagai riwayat dan terlihat OPD serta pemeriksa. */
export async function catatRekomendasi(u: PenggunaSesi, i: InputRekomendasi, klien: InfoKlien): Promise<Hasil> {
  if (u.peranAktif !== "koordinator") throw new AksesDitolak();
  const x = await cariLangkah(i.opdId, i.kunci);
  if (!x) return gagal("Langkah tidak ditemukan pada periode berjalan.");
  pastikanDimensi(u, x.l.dimensiNo);
  const k = kolomLangkah(x.l);
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const { id } = await repo.tambahRekomendasi(tx, {
      periode_tahun: x.tahun, opd_id: i.opdId, dimensi_no: x.l.dimensiNo, langkah_id: k.langkah, kegiatan_id: k.kegiatan, isi: i.isi, dibuat_oleh: u.id,
    });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "koordinator.rekomendasi", entitas: "rekomendasi_langkah", entitasId: id, ip: klien.ip, dataBaru: i });
    return { ok: true, id, pesan: "Rekomendasi tersimpan dan terlihat oleh OPD serta pemeriksa." };
  });
}

/** KO-04/KO-05: mencatat masalah baru atau mengubah yang belum selesai. */
export async function simpanMasalah(u: PenggunaSesi, i: InputMasalah, klien: InfoKlien): Promise<Hasil> {
  pastikanDimensi(u, i.dimensiNo);
  if (!(await repo.opdSah(db(), i.opdIds))) return gagal("Ada perangkat daerah yang tidak dikenal.", "opdIds");
  const isi = { judul: i.judul, penyebab: i.penyebab, tindak_lanjut: i.tindakLanjut, penanggung_jawab: i.penanggungJawab, tenggat: i.tenggat, lintas_sektor: i.lintasSektor };
  const audit = { penggunaId: u.id, peran: u.peranAktif, entitas: "masalah", ip: klien.ip, dataBaru: { ...isi, opdIds: i.opdIds } };

  if (i.id) {
    const id = i.id;
    return db().transaction().execute(async (tx): Promise<Hasil> => {
      const m = await repo.kunciMasalah(tx, id);
      if (!m) return gagal(TIDAK_ADA);
      // Dimensi masalah yang tersimpan yang menentukan hak, bukan yang dikirim formulir.
      pastikanDimensi(u, m.dimensi_no);
      if (m.status === "selesai") return gagal("Masalah sudah selesai. Buka lagi dulu bila perlu diubah.");
      if (m.status === "dalam_penanganan" && !(isi.tindak_lanjut && isi.penanggung_jawab && isi.tenggat)) return gagal(RENCANA_KURANG);
      // Hanya perubahan yang dilihat OPD yang memunculkan lagi tanda belum dibaca.
      const berubah = (["judul", "penyebab", "tindak_lanjut", "penanggung_jawab", "tenggat"] as const).some((k) => m[k] !== isi[k]);
      await repo.ubahMasalah(tx, id, isi, berubah);
      await repo.gantiOpdMasalah(tx, id, i.opdIds);
      await repo.catatRiwayat(tx, { masalah_id: id, pengguna_id: u.id, aksi: "ubah", catatan: null });
      await catatAudit(tx, { ...audit, aksi: "koordinator.ubah-masalah", entitasId: id });
      return { ok: true, id, pesan: "Perubahan disimpan." };
    });
  }

  const periode = await dataPeriodeBerjalan();
  if (!periode) return gagal(TANPA_PERIODE);
  const asal = bacaAsal(i.asal);
  if (i.asal && !asal) return gagal("Langkah asal tidak dikenal.");
  const x = asal ? await cariLangkah(asal.opdId, asal.kunci) : null;
  if (asal && (!x || x.l.dimensiNo !== i.dimensiNo || !x.l.kejadian.some((k) => k.ke === asal.ke))) return gagal("Langkah asal tidak ditemukan di dimensi ini.");
  const k = x ? kolomLangkah(x.l) : null;
  try {
    return await db().transaction().execute(async (tx): Promise<Hasil> => {
      const id = await repo.tambahMasalah(tx, {
        ...isi, periode_tahun: periode.tahun, dimensi_no: i.dimensiNo, hasil: null, dibuat_oleh: u.id,
        asal_opd_id: asal?.opdId ?? null, asal_langkah_id: k?.langkah ?? null, asal_kegiatan_id: k?.kegiatan ?? null, asal_kejadian: asal?.ke ?? null,
      });
      await repo.gantiOpdMasalah(tx, id, i.opdIds);
      await repo.catatRiwayat(tx, { masalah_id: id, pengguna_id: u.id, aksi: "catat", catatan: null });
      await catatAudit(tx, { ...audit, aksi: "koordinator.catat-masalah", entitasId: id });
      return { ok: true, id, pesan: "Masalah dicatat." };
    });
  } catch (e) {
    return galatAsal(e);
  }
}

/** Satu langkah hanya boleh punya satu masalah yang belum selesai (dijaga indeks unik database). */
function galatAsal(e: unknown): Hasil {
  if ((e as { constraint?: string }).constraint === "masalah_asal_belum_selesai") return gagal("Langkah ini sudah punya masalah yang belum selesai di register.");
  throw e;
}

const RENCANA_KURANG = "Isi dulu tindak lanjut, penanggung jawab, dan tenggat sebelum masalah ditangani.";

export async function ubahStatusMasalah(u: PenggunaSesi, i: InputStatusMasalah, klien: InfoKlien): Promise<Hasil> {
  if (u.peranAktif !== "koordinator") throw new AksesDitolak();
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const m = await repo.kunciMasalah(tx, i.id);
    if (!m) return gagal(TIDAK_ADA);
    pastikanDimensi(u, m.dimensi_no);
    const dari: StatusMasalah = m.status;
    if (!bolehPindah(dari, i.ke)) return gagal(`Masalah berstatus ${LABEL_MASALAH[dari].toLowerCase()}, tidak bisa langsung menjadi ${LABEL_MASALAH[i.ke].toLowerCase()}.`);
    if (dari === "terbuka" && !(m.tindak_lanjut && m.penanggung_jawab && m.tenggat)) return gagal(RENCANA_KURANG);
    if (dari !== "terbuka" && (i.catatan?.length ?? 0) < 10) return gagal(i.ke === "selesai" ? "Tulis hasil penyelesaian minimal 10 karakter." : "Tulis alasan membuka lagi minimal 10 karakter.", "catatan");
    await repo.ubahStatus(tx, i.id, i.ke, i.ke === "selesai" ? i.catatan : undefined);
    const aksi = i.ke === "selesai" ? "selesai" : dari === "selesai" ? "buka-lagi" : "tangani";
    await repo.catatRiwayat(tx, { masalah_id: i.id, pengguna_id: u.id, aksi, catatan: i.catatan });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "koordinator.status-masalah", entitas: "masalah", entitasId: i.id, ip: klien.ip, dataLama: { status: dari }, dataBaru: { status: i.ke, catatan: i.catatan } });
    return { ok: true, id: i.id, pesan: `Status: ${LABEL_MASALAH[i.ke]}.` };
  }).catch(galatAsal);
}

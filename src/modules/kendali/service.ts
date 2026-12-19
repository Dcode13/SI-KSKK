import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataPantauan } from "@/modules/koordinator";
import { aksiTersedia, ATURAN, CATATAN_MIN, labelStatus } from "./aturan";
import { siapkanLampiran, simpanLampiran, type Unggahan } from "./lampiran";
import * as repo from "./repository";
import type { InputKirim, InputTindak } from "./schema";

// Rekomendasi kebijakan ke Bupati. HK-01 (SK diktum KELIMA): selalu lewat Sekda sebagai Ketua Tim.

export const PERAN_REKOMENDASI = ["koordinator", "ketua", "pengarah"] as const;

export function cakupanRekomendasi(u: PenggunaSesi): repo.Cakupan {
  if (u.peranAktif === "koordinator") return { jenis: "koordinator", dimensi: cakupanAktif(u).dimensi };
  if (u.peranAktif === "ketua" || u.peranAktif === "pengarah") return { jenis: u.peranAktif };
  throw new AksesDitolak();
}

export type Hasil = { ok: true; id: string; pesan: string } | { ok: false; pesan: string; kolom?: string };
/** KO-08: kirim rekomendasi ke meja Sekda, dengan dasar data dimensi yang dibekukan saat itu. */
export async function kirimRekomendasi(u: PenggunaSesi, i: InputKirim, berkas: Unggahan | null, klien: InfoKlien): Promise<Hasil> {
  if (u.peranAktif !== "koordinator" || !cakupanAktif(u).dimensi.includes(i.dimensiNo)) throw new AksesDitolak();
  if (i.masalahId && (await repo.masalahDimensi(db(), i.masalahId))?.dimensi_no !== i.dimensiNo) return { ok: false, pesan: "Masalah asal tidak ditemukan di dimensi ini." };
  const hariIni = hariIniWita();
  const p = await dataPantauan(u, { dimensi: i.dimensiNo, opd: null, buka: null }, hariIni);
  if (!p.periode) return { ok: false, pesan: "Tidak ada periode yang berjalan." };
  const tahun = p.periode.tahun;
  const dasar = { capaian: p.capaianDimensi, rata: p.nilaiDimensi, bermasalah: p.jumlah.bermasalah, masalahTerbuka: p.jumlah.masalahTerbuka, posisi: hariIni };
  const l = await siapkanLampiran(berkas);
  if (!l.ok) return l;
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const id = await repo.tambah(tx, { periode_tahun: tahun, dimensi_no: i.dimensiNo, masalah_id: i.masalahId, isu: i.isu, usulan: i.usulan, urgensi: i.urgensi, dasar, dibuat_oleh: u.id });
    await repo.catatJejak(tx, { rekomendasi_id: id, pengguna_id: u.id, peran: u.peranAktif, aksi: "kirim", catatan: null, berkas_id: await simpanLampiran(tx, l.lampiran, u.id) });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kendali.kirim-rekomendasi", entitas: "rekomendasi_bupati", entitasId: id, ip: klien.ip, dataBaru: { ...i, dasar } });
    return { ok: true, id, pesan: "Rekomendasi dikirim ke Sekda." };
  });
}

/** Satu pintu untuk semua perpindahan: disposisi Sekda, keputusan Bupati, hasil kajian, dan tarik kembali. */
export async function tindakRekomendasi(u: PenggunaSesi, i: InputTindak, berkas: Unggahan | null, klien: InfoKlien): Promise<Hasil> {
  const cakupan = cakupanRekomendasi(u);
  const aturan = ATURAN[i.aksi];
  if (aturan.peran !== u.peranAktif) throw new AksesDitolak();
  if (!(await repo.satu(db(), cakupan, i.id))) return { ok: false, pesan: "Rekomendasi tidak ditemukan." };
  if (aturan.wajibCatatan && (i.catatan?.length ?? 0) < CATATAN_MIN) return { ok: false, kolom: "catatan", pesan: `Tulis catatan minimal ${CATATAN_MIN} karakter.` };
  const l = await siapkanLampiran(berkas);
  if (!l.ok) return l;
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const r = await repo.kunci(tx, i.id);
    // Versi harus sama dengan yang dilihat, supaya tidak ada keputusan atas isi yang sudah berubah.
    if (!r || r.versi !== i.versi) return { ok: false, pesan: "Rekomendasi ini baru saja berubah. Muat ulang halaman untuk melihat keadaan terbaru." };
    if (!aksiTersedia(u.peranAktif, { status: r.status, pernahDiteruskan: r.pernah_diteruskan }).includes(i.aksi)) {
      return { ok: false, pesan: `Tindakan ini tidak bisa dilakukan: status sekarang "${labelStatus(r.status, r.keputusan)}".` };
    }
    await repo.pindah(tx, i.id, { status: aturan.ke, keputusan: aturan.keputusan, diteruskan: i.aksi === "teruskan", baruPengirim: u.peranAktif !== "koordinator", baruKetua: u.peranAktif === "pengarah" });
    await repo.catatJejak(tx, { rekomendasi_id: i.id, pengguna_id: u.id, peran: u.peranAktif, aksi: i.aksi, catatan: i.catatan, berkas_id: await simpanLampiran(tx, l.lampiran, u.id) });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kendali.tindak-rekomendasi", entitas: "rekomendasi_bupati", entitasId: i.id, ip: klien.ip, dataLama: { status: r.status }, dataBaru: { aksi: i.aksi, status: aturan.ke, catatan: i.catatan } });
    return { ok: true, id: i.id, pesan: `Tersimpan: ${labelStatus(aturan.ke, aturan.keputusan ?? null)}.` };
  });
}

/** Menghapus tanda kabar baru bagi pengirim atau Ketua saat rekomendasinya dibuka. */
export async function tandaiDilihat(u: PenggunaSesi, id: string, versi: number): Promise<void> {
  const c = cakupanRekomendasi(u);
  if (c.jenis === "pengarah" || !(await repo.satu(db(), c, id))) return;
  await repo.hapusTanda(db(), id, versi, c.jenis === "ketua" ? "baru_ketua" : "baru_pengirim");
}

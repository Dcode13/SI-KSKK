import "server-only";
import { randomUUID } from "node:crypto";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import { hariIniWita } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan } from "@/modules/master";
import { aksiArahan, ATURAN_ARAHAN, bacaPenerima, LABEL_ARAHAN } from "./arahan-aturan";
import * as repo from "./arahan-repository";
import { CATATAN_MIN } from "./aturan";
import { siapkanLampiran, simpanLampiran, type Unggahan } from "./lampiran";
import { satu as satuRekomendasi } from "./repository";
import type { InputArahan, InputTindakArahan } from "./schema";
import type { Hasil } from "./service";

// Arahan Ketua Tim (SK diktum KETIGA huruf B; AR-01 s.d. AR-05; keputusan 0009).

export const PERAN_ARAHAN = ["ketua", "koordinator", "sekretaris", "sekretariat", "operator", "kepala_opd"] as const;

export function cakupanArahan(u: PenggunaSesi): repo.CakupanArahan {
  const { opdIds, dimensi } = cakupanAktif(u);
  switch (u.peranAktif) {
    case "ketua": return { jenis: "ketua" };
    case "koordinator": return { jenis: "penerima", penerima: "koordinator", dimensi };
    case "sekretaris":
    case "sekretariat": return { jenis: "penerima", penerima: u.peranAktif };
    case "operator":
    case "kepala_opd":
      if (opdIds[0]) return { jenis: "penerima", penerima: "opd", opdId: opdIds[0] };
  }
  throw new AksesDitolak();
}

/** Membuat satu arahan per penerima, masing-masing dengan status sendiri. */
export async function buatArahan(u: PenggunaSesi, i: InputArahan, berkas: Unggahan | null, klien: InfoKlien): Promise<Hasil> {
  if (u.peranAktif !== "ketua") throw new AksesDitolak();
  const tujuan = i.penerima.map(bacaPenerima);
  const opd = new Set((await repo.daftarOpd(db())).map((o) => o.id));
  if (tujuan.some((t) => !t || (t.opdId && !opd.has(t.opdId)))) return { ok: false, kolom: "penerima", pesan: "Ada penerima yang tidak dikenal." };
  if (i.tenggat < hariIniWita()) return { ok: false, kolom: "tenggat", pesan: "Tenggat tidak boleh sebelum hari ini." };
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { ok: false, pesan: "Tidak ada periode yang berjalan." };
  if (i.rekomendasiId && !(await satuRekomendasi(db(), { jenis: "ketua" }, i.rekomendasiId))) return { ok: false, pesan: "Rekomendasi asal tidak ditemukan." };
  const l = await siapkanLampiran(berkas);
  if (!l.ok) return l;
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const grup = randomUUID();
    const berkasId = await simpanLampiran(tx, l.lampiran, u.id);
    let pertama = "";
    for (const t of tujuan) {
      const id = await repo.tambah(tx, {
        grup_id: grup, periode_tahun: periode.tahun, penerima: t!.penerima, dimensi_no: t!.dimensiNo, opd_id: t!.opdId, rekomendasi_id: i.rekomendasiId,
        judul: i.judul, isi: i.isi, tenggat: i.tenggat, dibuat_oleh: u.id,
      });
      pertama ||= id;
      await repo.catatJejak(tx, { arahan_id: id, pengguna_id: u.id, peran: u.peranAktif, aksi: "buat", catatan: null, berkas_id: berkasId });
    }
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kendali.buat-arahan", entitas: "arahan", entitasId: grup, ip: klien.ip, dataBaru: i });
    return { ok: true, id: pertama, pesan: `Arahan dikirim ke ${tujuan.length} penerima.` };
  });
}

export async function tindakArahan(u: PenggunaSesi, i: InputTindakArahan, berkas: Unggahan | null, klien: InfoKlien): Promise<Hasil> {
  const c = cakupanArahan(u);
  const a = ATURAN_ARAHAN[i.aksi];
  if (a.pihak !== c.jenis) throw new AksesDitolak();
  if (!(await repo.satu(db(), c, i.id))) return { ok: false, pesan: "Arahan tidak ditemukan." };
  if (a.wajibCatatan && (i.catatan?.length ?? 0) < CATATAN_MIN) return { ok: false, kolom: "catatan", pesan: `Tulis catatan minimal ${CATATAN_MIN} karakter.` };
  const tenggat = i.aksi === "kembalikan" ? i.tenggat : null;
  if (tenggat && tenggat < hariIniWita()) return { ok: false, kolom: "tenggat", pesan: "Tenggat baru tidak boleh sebelum hari ini." };
  const l = await siapkanLampiran(berkas);
  if (!l.ok) return l;
  return db().transaction().execute(async (tx): Promise<Hasil> => {
    const r = await repo.kunci(tx, i.id);
    if (!r || r.versi !== i.versi) return { ok: false, pesan: "Arahan ini baru saja berubah. Muat ulang halaman untuk melihat keadaan terbaru." };
    if (!aksiArahan(a.pihak, r.status).includes(i.aksi)) return { ok: false, pesan: `Tindakan ini tidak bisa dilakukan: status sekarang "${LABEL_ARAHAN[r.status]}".` };
    await repo.pindah(tx, i.id, a.ke, tenggat);
    await repo.catatJejak(tx, { arahan_id: i.id, pengguna_id: u.id, peran: u.peranAktif, aksi: i.aksi, catatan: i.catatan, berkas_id: await simpanLampiran(tx, l.lampiran, u.id) });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kendali.tindak-arahan", entitas: "arahan", entitasId: i.id, ip: klien.ip, dataLama: { status: r.status, tenggat: r.tenggat }, dataBaru: { aksi: i.aksi, status: a.ke, catatan: i.catatan, tenggat } });
    return { ok: true, id: i.id, pesan: `Tersimpan: ${LABEL_ARAHAN[a.ke]}.` };
  });
}

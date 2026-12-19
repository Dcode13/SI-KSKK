import "server-only";
import type { PenggunaSesi } from "@/core/auth/peran";
import { db } from "@/core/db";
import { dataPeriodeBerjalan } from "@/modules/master";
import { hariIniWita } from "@/core/lib/tanggal";
import { arahanRekomendasi } from "./arahan-data";
import { aksiTersedia, labelStatus, type DasarData } from "./aturan";
import * as repo from "./repository";
import { cakupanRekomendasi } from "./service";

const formatWaktu = (d: Date) =>
  d.toLocaleString("id-ID", { timeZone: "Asia/Makassar", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Angka merah: yang menunggu keputusan (Sekda, Bupati), atau kabar yang belum dibuka (Koordinator, Sekda). */
export const jumlahRekomendasiPerlu = (u: PenggunaSesi) => repo.hitungPerlu(db(), cakupanRekomendasi(u));

export async function dataRekomendasiBupati(u: PenggunaSesi, diminta: { buka: string | null; masalah: string | null }) {
  const c = cakupanRekomendasi(u);
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { periode: null } as const;
  const [baris, dimensi] = await Promise.all([repo.daftar(db(), c, periode.tahun), repo.namaDimensi(db())]);
  const rekomendasi = baris.map((r) => {
    const aksi = aksiTersedia(u.peranAktif, { status: r.status, pernahDiteruskan: r.pernah_diteruskan });
    const kabar = c.jenis === "ketua" ? r.baru_ketua : c.jenis === "koordinator" ? r.baru_pengirim : false;
    return {
      id: r.id, versi: r.versi, dimensiNo: r.dimensi_no, dimensiNama: r.dimensi_nama, isu: r.isu, usulan: r.usulan, urgensi: r.urgensi, status: r.status,
      keputusan: r.keputusan, label: labelStatus(r.status, r.keputusan), dasar: r.dasar as DasarData, masalahId: r.masalah_id, pengirim: r.pengirim, dikirimPada: formatWaktu(r.dibuat_pada),
      pernahDiteruskan: r.pernah_diteruskan, aksi, kabar,
      /** Menunggu giliran peran ini: Sekda di meja, Bupati memutuskan, Koordinator mengkaji. */
      perlu: (c.jenis === "ketua" && r.status === "di_ketua") || (c.jenis === "pengarah" && r.status === "di_pengarah") || (c.jenis === "koordinator" && r.status === "kajian"),
    };
  });
  const dibuka = diminta.buka ? rekomendasi.find((r) => r.id === diminta.buka) ?? null : null;
  const masalah = c.jenis === "koordinator" && diminta.masalah ? await repo.masalahDimensi(db(), diminta.masalah) : undefined;
  return {
    periode,
    peran: c.jenis,
    /** Dimensi yang boleh dikirimi rekomendasi oleh Koordinator ini. */
    dimensi: c.jenis === "koordinator" ? dimensi.filter((d) => c.dimensi.includes(d.no)) : [],
    rekomendasi,
    dibuka,
    jejak: dibuka
      ? (await repo.jejak(db(), dibuka.id)).map((j) => ({
          waktu: formatWaktu(j.waktu), aksi: j.aksi, catatan: j.catatan, peran: j.peran, nama: j.nama, berkas: j.berkas_id ? { id: j.berkas_id, nama: j.nama_asli! } : null,
        }))
      : [],
    /** KM-08: arahan yang diturunkan dari rekomendasi ini, beserta statusnya. */
    arahan: dibuka ? await arahanRekomendasi(dibuka.id, hariIniWita()) : [],
    /** KO-09: isian awal dari register masalah. */
    awal: masalah && c.jenis === "koordinator" && c.dimensi.includes(masalah.dimensi_no)
      ? { masalahId: masalah.id, dimensiNo: masalah.dimensi_no, isu: masalah.judul, usulan: [masalah.tindak_lanjut, `Penyebab: ${masalah.penyebab}`].filter(Boolean).join("\n\n") }
      : null,
  } as const;
}

/** Lampiran rekomendasi yang boleh dibuka pengguna ini, atau null. */
export async function lampiranRekomendasi(u: PenggunaSesi, berkasId: string) {
  if (u.peranAktif !== "koordinator" && u.peranAktif !== "ketua" && u.peranAktif !== "pengarah") return null;
  const b = await repo.lampiran(db(), berkasId);
  return b && (await repo.satu(db(), cakupanRekomendasi(u), b.rekomendasi_id)) ? b : null;
}

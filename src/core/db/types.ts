// Tipe tabel database untuk Kysely.
//
// Ditulis tangan untuk tahap awal dan HARUS sama dengan database/migrations.
// Setelah database tersedia, jalankan `npm run db:types` untuk membuat
// types.generated.ts lalu bandingkan; ke depan berkas hasil generate yang dipakai.
import type { ColumnType, Generated, Insertable, Selectable, Updateable } from "kysely";

type Waktu = ColumnType<Date, Date | string | undefined, Date | string>;
type WaktuOpsional = ColumnType<Date | null, Date | string | null | undefined, Date | string | null>;
/** bigint dari PostgreSQL dikembalikan `pg` sebagai string. */
type BigintId = ColumnType<string, never, never>;

export type KodePeran =
  | "pengarah"
  | "ketua"
  | "sekretaris"
  | "sekretariat"
  | "koordinator"
  | "kepala_opd"
  | "operator"
  | "admin";

export interface LogAuditTabel {
  id: BigintId;
  waktu: Generated<Date>;
  pengguna_id: string | null;
  peran: string | null;
  aksi: string;
  entitas: string | null;
  entitas_id: string | null;
  data_lama: unknown;
  data_baru: unknown;
  ip: string | null;
}

export interface OpdTabel {
  id: Generated<string>;
  kode: string;
  nama: string;
  singkatan: string | null;
  aktif: Generated<boolean>;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface DimensiTabel {
  no: number;
  nama: string;
  aktif: Generated<boolean>;
  koordinator: string | null;
}

export type StatusKatalog = "draf" | "berlaku" | "arsip";
export type StatusPeriode = "persiapan" | "berjalan" | "ditutup";
export type JenisBatasDb = "tanggal_ta" | "relatif_peristiwa" | "berkala" | "berkelanjutan" | "bersyarat" | "belum_dipetakan";
export type PelaksanaLangkah = "semua_opd" | "opd_tertentu" | "kabupaten" | "belum_ditentukan";
/** jsonb: dibaca sebagai objek, ditulis sebagai teks JSON. Bentuknya diatur modul master (aturan-batas.ts). */
type Jsonb = ColumnType<unknown, string, string>;

export interface KatalogVersiTabel {
  id: Generated<string>;
  nama: string;
  dasar_hukum: string | null;
  berkas_nama: string;
  berkas_sha256: string;
  status: Generated<StatusKatalog>;
  diimpor_oleh: string | null;
  ditetapkan_pada: WaktuOpsional;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface KatalogSubbabTabel {
  id: Generated<string>;
  versi_id: string;
  dimensi_no: number;
  urutan: number;
  kode: string | null;
  judul: string;
}

export interface KatalogLangkahTabel {
  id: Generated<string>;
  versi_id: string;
  subbab_id: string;
  dimensi_no: number;
  urutan: number;
  no_asli: string | null;
  langkah: string;
  variabel: string | null;
  sumber_bukti: string | null;
  batas_teks: string | null;
  target_ketepatan: string | null;
  jenis_batas: JenisBatasDb;
  aturan_batas: Jsonb;
  pelaksana: Generated<PelaksanaLangkah>;
}

export interface KatalogLangkahOpdTabel {
  langkah_id: string;
  opd_id: string;
}

export interface PeriodeTabel {
  tahun: number;
  katalog_versi_id: string | null;
  status: Generated<StatusPeriode>;
  catatan: string | null;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface PenggunaTabel {
  id: Generated<string>;
  nip: string | null;
  username: string;
  nama: string;
  jabatan: string | null;
  email: string | null;
  no_hp: string | null;
  hash_sandi: string;
  wajib_ganti_sandi: Generated<boolean>;
  aktif: Generated<boolean>;
  gagal_masuk: Generated<number>;
  terkunci_sampai: WaktuOpsional;
  sandi_diubah_pada: WaktuOpsional;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface PeranPenggunaTabel {
  id: Generated<string>;
  pengguna_id: string;
  peran: KodePeran;
  opd_id: string | null;
  dimensi_no: number | null;
  aktif: Generated<boolean>;
  dibuat_pada: Generated<Date>;
}

export interface SesiTabel {
  id: Generated<string>;
  pengguna_id: string;
  hash_token: Buffer;
  peran_aktif: KodePeran | null;
  dibuat_pada: Generated<Date>;
  aktif_terakhir: Generated<Date>;
  kedaluwarsa_pada: Waktu;
  dicabut_pada: WaktuOpsional;
  alasan_cabut: string | null;
  ip: string | null;
  user_agent: string | null;
}

export interface PercobaanMasukTabel {
  id: BigintId;
  waktu: Generated<Date>;
  pengenal: string;
  ip: string | null;
  berhasil: boolean;
}

export type StatusRealisasiDb = "draf" | "diajukan" | "diperiksa" | "dikembalikan" | "terverifikasi";
type Tanggal = ColumnType<string | null, string | null | undefined, string | null>;

export interface BerkasTabel {
  id: Generated<string>;
  nama_asli: string;
  tipe: string;
  ukuran: number;
  sha256: string;
  lokasi: string;
  diunggah_oleh: string;
  dibuat_pada: Generated<Date>;
}

export interface RealisasiTabel {
  id: Generated<string>;
  periode_tahun: number;
  opd_id: string;
  /** Langkah katalog Instrumen; null bila isian untuk kegiatan khusus OPD (kegiatan_id). */
  langkah_id: string | null;
  kegiatan_id: string | null;
  kejadian: Generated<number>;
  status: Generated<StatusRealisasiDb>;
  /** date: dikembalikan sebagai teks YYYY-MM-DD (lihat core/db/client.ts). */
  tgl_realisasi: Tanggal;
  tautan: string | null;
  keterangan: string | null;
  diajukan_oleh: string | null;
  diajukan_pada: WaktuOpsional;
  diubah_oleh: string | null;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
  /** Usulan ketepatan Sekretariat (0/50/100), diisi saat diteruskan ke Sekretaris. */
  usulan_ketepatan: number | null;
  catatan_periksa: string | null;
  diperiksa_oleh: string | null;
  diperiksa_pada: WaktuOpsional;
  /** Catatan pengembalian terakhir ke OPD. */
  catatan_kembali: string | null;
  /** Hasil penetapan Sekretaris (dibekukan). */
  skor_kecepatan: number | null;
  ketepatan_akhir: number | null;
  /** numeric dikembalikan pg sebagai teks. */
  nilai_langkah: ColumnType<string | null, number | null | undefined, number | null>;
  dinilai: boolean | null;
  catatan_penetapan: string | null;
  ditetapkan_oleh: string | null;
  ditetapkan_pada: WaktuOpsional;
  catatan_sekretaris: string | null;
}

export interface RealisasiBuktiTabel {
  realisasi_id: string;
  slot: number;
  berkas_id: string;
}

export interface RiwayatRealisasiTabel {
  id: BigintId;
  realisasi_id: string;
  waktu: Generated<Date>;
  pengguna_id: string | null;
  peran: string | null;
  aksi: string;
  catatan: string | null;
}

export interface PeristiwaTabel {
  id: Generated<string>;
  kunci: string;
  /** date sebagai teks YYYY-MM-DD */
  tanggal: string;
  catatan: string | null;
  dicatat_oleh: string | null;
  dibuat_pada: Generated<Date>;
}

export type StatusKegiatanDb = "draf" | "diajukan" | "disahkan" | "dikembalikan";

export interface KegiatanKhususTabel {
  id: Generated<string>;
  periode_tahun: number;
  opd_id: string;
  dimensi_no: number;
  kode: string | null;
  langkah: string;
  variabel: string | null;
  sumber_bukti: string | null;
  /** date sebagai teks YYYY-MM-DD */
  batas: string;
  target_ketepatan: string;
  status: Generated<StatusKegiatanDb>;
  catatan_sekretariat: string | null;
  dibuat_oleh: string;
  diajukan_pada: WaktuOpsional;
  diputuskan_oleh: string | null;
  diputuskan_pada: WaktuOpsional;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface RekomendasiLangkahTabel {
  id: Generated<string>;
  periode_tahun: number;
  opd_id: string;
  dimensi_no: number;
  langkah_id: string | null;
  kegiatan_id: string | null;
  isi: string;
  dibuat_oleh: string;
  dibuat_pada: Generated<Date>;
}

export type StatusMasalahDb = "terbuka" | "dalam_penanganan" | "selesai";

export interface MasalahTabel {
  id: Generated<string>;
  periode_tahun: number;
  dimensi_no: number;
  judul: string;
  penyebab: string;
  tindak_lanjut: string | null;
  penanggung_jawab: string | null;
  /** date sebagai teks YYYY-MM-DD */
  tenggat: string | null;
  lintas_sektor: Generated<boolean>;
  status: Generated<StatusMasalahDb>;
  hasil: string | null;
  asal_opd_id: string | null;
  asal_langkah_id: string | null;
  asal_kegiatan_id: string | null;
  asal_kejadian: number | null;
  dibuat_oleh: string;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
  selesai_pada: WaktuOpsional;
  versi: Generated<number>;
}

export interface CatatanDibacaTabel {
  pengguna_id: string;
  masalah_id: string | null;
  rekomendasi_id: string | null;
  versi: number;
  dibaca_pada: Generated<Date>;
}

export interface MasalahOpdTabel {
  masalah_id: string;
  opd_id: string;
}

export interface RekomendasiBupatiTabel {
  id: Generated<string>;
  periode_tahun: number;
  dimensi_no: number;
  masalah_id: string | null;
  isu: string;
  usulan: string;
  urgensi: "biasa" | "segera" | "sangat_segera";
  dasar: ColumnType<unknown, string, never>;
  status: Generated<"di_ketua" | "ditindaklanjuti" | "dirapatkan" | "di_pengarah" | "diputuskan" | "kajian" | "diarsipkan" | "ditarik">;
  keputusan: "setuju" | "setuju_catatan" | "tolak" | "kajian" | null;
  pernah_diteruskan: Generated<boolean>;
  versi: Generated<number>;
  baru_pengirim: Generated<boolean>;
  baru_ketua: Generated<boolean>;
  dibuat_oleh: string;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface JejakRekomendasiTabel {
  id: BigintId;
  rekomendasi_id: string;
  waktu: Generated<Date>;
  pengguna_id: string;
  peran: string;
  aksi: string;
  catatan: string | null;
  berkas_id: string | null;
}

export interface ArahanTabel {
  id: Generated<string>;
  grup_id: string;
  periode_tahun: number;
  penerima: "koordinator" | "sekretaris" | "sekretariat" | "opd";
  dimensi_no: number | null;
  opd_id: string | null;
  rekomendasi_id: string | null;
  judul: string;
  isi: string;
  /** date sebagai teks YYYY-MM-DD */
  tenggat: string;
  status: Generated<"terbuka" | "dilaporkan" | "selesai" | "dibatalkan">;
  versi: Generated<number>;
  dibuat_oleh: string;
  dibuat_pada: Generated<Date>;
  diubah_pada: Generated<Date>;
}

export interface JejakArahanTabel {
  id: BigintId;
  arahan_id: string;
  waktu: Generated<Date>;
  pengguna_id: string;
  peran: string;
  aksi: string;
  catatan: string | null;
  berkas_id: string | null;
}

export interface RiwayatMasalahTabel {
  id: BigintId;
  masalah_id: string;
  waktu: Generated<Date>;
  pengguna_id: string | null;
  aksi: string;
  catatan: string | null;
}

export interface RincianTahapanTabel {
  id: Generated<string>;
  periode_tahun: number;
  opd_id: string;
  langkah_id: string;
  urutan: number;
  uraian: string;
  /** date sebagai teks YYYY-MM-DD */
  tanggal: Tanggal;
  kode: string | null;
  variabel: string | null;
  /** Sumber bukti rincian: menjadi butir unggahan tambahan pada langkah induk. */
  sumber_bukti: string | null;
  target_ketepatan: string | null;
  dibuat_oleh: string;
  dibuat_pada: Generated<Date>;
}

export interface Database {
  log_audit: LogAuditTabel;
  opd: OpdTabel;
  dimensi: DimensiTabel;
  pengguna: PenggunaTabel;
  peran_pengguna: PeranPenggunaTabel;
  sesi: SesiTabel;
  percobaan_masuk: PercobaanMasukTabel;
  katalog_versi: KatalogVersiTabel;
  katalog_subbab: KatalogSubbabTabel;
  katalog_langkah: KatalogLangkahTabel;
  katalog_langkah_opd: KatalogLangkahOpdTabel;
  periode: PeriodeTabel;
  berkas: BerkasTabel;
  realisasi: RealisasiTabel;
  realisasi_bukti: RealisasiBuktiTabel;
  riwayat_realisasi: RiwayatRealisasiTabel;
  peristiwa: PeristiwaTabel;
  kegiatan_khusus: KegiatanKhususTabel;
  rincian_tahapan: RincianTahapanTabel;
  rekomendasi_langkah: RekomendasiLangkahTabel;
  masalah: MasalahTabel;
  masalah_opd: MasalahOpdTabel;
  riwayat_masalah: RiwayatMasalahTabel;
  catatan_dibaca: CatatanDibacaTabel;
  rekomendasi_bupati: RekomendasiBupatiTabel;
  jejak_rekomendasi: JejakRekomendasiTabel;
  arahan: ArahanTabel;
  jejak_arahan: JejakArahanTabel;
}

export type Pengguna = Selectable<PenggunaTabel>;
export type PenggunaBaru = Insertable<PenggunaTabel>;
export type PenggunaUbah = Updateable<PenggunaTabel>;

-- Isian realisasi OPD atas langkah katalog, berkas bukti, dan riwayatnya.
-- Keputusan: docs/keputusan/0001 (Instrumen patokan) dan 0002 (operator mewakili OPD).

-- Berkas yang diunggah. Isi disimpan di disk (FILE_STORAGE_DIR); di sini hanya metadata.
CREATE TABLE berkas (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_asli     text NOT NULL,
  tipe          text NOT NULL,           -- MIME hasil deteksi isi, bukan dari nama berkas
  ukuran        integer NOT NULL,
  sha256        text NOT NULL,
  lokasi        text NOT NULL UNIQUE,    -- jalur relatif di dalam FILE_STORAGE_DIR
  diunggah_oleh uuid NOT NULL REFERENCES pengguna(id),
  dibuat_pada   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT berkas_ukuran_positif CHECK (ukuran > 0),
  CONSTRAINT berkas_lokasi_aman CHECK (lokasi !~ '(^/|\.\.|\\)')
);

-- Satu baris per (periode, OPD, langkah, kejadian). Kejadian > 1 untuk langkah berkala
-- (mis. triwulan I–IV). Baris tidak pernah dihapus walau pelaksana langkah berubah.
CREATE TABLE realisasi (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun   smallint NOT NULL REFERENCES periode(tahun),
  opd_id          uuid NOT NULL REFERENCES opd(id),
  langkah_id      uuid NOT NULL REFERENCES katalog_langkah(id),
  kejadian        smallint NOT NULL DEFAULT 1,
  status          text NOT NULL DEFAULT 'draf',
  tgl_realisasi   date,
  tautan          text,
  keterangan      text,
  diajukan_oleh   uuid REFERENCES pengguna(id),
  diajukan_pada   timestamptz,
  diubah_oleh     uuid REFERENCES pengguna(id),
  dibuat_pada     timestamptz NOT NULL DEFAULT now(),
  diubah_pada     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT realisasi_unik UNIQUE (periode_tahun, opd_id, langkah_id, kejadian),
  CONSTRAINT realisasi_kejadian CHECK (kejadian BETWEEN 1 AND 53),
  CONSTRAINT realisasi_status CHECK (status IN ('draf', 'diajukan', 'diperiksa', 'dikembalikan', 'terverifikasi')),
  CONSTRAINT realisasi_ajuan_lengkap CHECK (status IN ('draf', 'dikembalikan') OR (tgl_realisasi IS NOT NULL AND diajukan_oleh IS NOT NULL AND diajukan_pada IS NOT NULL)),
  CONSTRAINT realisasi_tautan_http CHECK (tautan IS NULL OR tautan ~ '^https?://')
);

CREATE INDEX realisasi_opd_idx ON realisasi (periode_tahun, opd_id);
CREATE INDEX realisasi_status_idx ON realisasi (periode_tahun, status);

CREATE TRIGGER realisasi_diubah_pada BEFORE UPDATE ON realisasi
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- Bukti per butir (slot) sumber bukti. Satu berkas per butir; mengganti = menimpa baris.
CREATE TABLE realisasi_bukti (
  realisasi_id  uuid NOT NULL REFERENCES realisasi(id) ON DELETE CASCADE,
  slot          smallint NOT NULL,
  berkas_id     uuid NOT NULL REFERENCES berkas(id),
  PRIMARY KEY (realisasi_id, slot),
  CONSTRAINT realisasi_bukti_slot CHECK (slot BETWEEN 1 AND 50)
);

-- Riwayat langkah untuk ditampilkan (siapa, kapan, apa). Hanya boleh ditambah.
CREATE TABLE riwayat_realisasi (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  realisasi_id  uuid NOT NULL REFERENCES realisasi(id),
  waktu         timestamptz NOT NULL DEFAULT now(),
  pengguna_id   uuid REFERENCES pengguna(id),
  peran         text,
  aksi          text NOT NULL,
  catatan       text
);

CREATE INDEX riwayat_realisasi_idx ON riwayat_realisasi (realisasi_id, waktu);

CREATE TRIGGER riwayat_realisasi_hanya_tambah
BEFORE UPDATE OR DELETE ON riwayat_realisasi
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus();

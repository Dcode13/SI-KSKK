-- Keputusan 0003: Instrumen menjadi kerangka rencana aksi setiap OPD.
-- Menggantikan impor Form OPD bebas + pencocokan padanan (0009), yang menghasilkan langkah ganda.
--   * Langkah Instrumen yang berlaku bagi OPD = daftar wajib (tidak disimpan ulang, dibaca dari katalog).
--   * Rincian tahapan OPD di bawah langkah Instrumen = catatan kerja, TIDAK dinilai terpisah.
--   * Kegiatan khusus OPD (program teknis yang tidak ada di Instrumen) = dinilai setelah disahkan Sekretariat.

-- 1. Bongkar rencana aksi hasil impor bebas (0009).
ALTER TABLE realisasi DROP CONSTRAINT realisasi_satu_langkah;
DROP INDEX realisasi_unik_opd;
ALTER TABLE realisasi DROP COLUMN ra_langkah_id;
DROP TABLE rencana_aksi_langkah;
DROP TABLE rencana_aksi;
DROP FUNCTION rencana_aksi_langkah_terkunci();

-- 2. Kegiatan khusus OPD.
CREATE TABLE kegiatan_khusus (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun       smallint NOT NULL REFERENCES periode(tahun),
  opd_id              uuid NOT NULL REFERENCES opd(id),
  dimensi_no          smallint NOT NULL REFERENCES dimensi(no),
  kode                text,
  langkah             text NOT NULL,
  variabel            text,
  sumber_bukti        text,
  batas               date NOT NULL,
  target_ketepatan    text NOT NULL,
  status              text NOT NULL DEFAULT 'draf',
  catatan_sekretariat text,
  dibuat_oleh         uuid NOT NULL REFERENCES pengguna(id),
  diajukan_pada       timestamptz,
  diputuskan_oleh     uuid REFERENCES pengguna(id),
  diputuskan_pada     timestamptz,
  dibuat_pada         timestamptz NOT NULL DEFAULT now(),
  diubah_pada         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT kegiatan_khusus_status CHECK (status IN ('draf', 'diajukan', 'disahkan', 'dikembalikan')),
  CONSTRAINT kegiatan_khusus_kembali_bercatatan CHECK (status <> 'dikembalikan' OR catatan_sekretariat IS NOT NULL),
  CONSTRAINT kegiatan_khusus_sah_lengkap CHECK (status <> 'disahkan' OR (diputuskan_oleh IS NOT NULL AND diputuskan_pada IS NOT NULL))
);

CREATE INDEX kegiatan_khusus_opd_idx ON kegiatan_khusus (periode_tahun, opd_id);
CREATE INDEX kegiatan_khusus_status_idx ON kegiatan_khusus (periode_tahun, status);

CREATE TRIGGER kegiatan_khusus_diubah_pada BEFORE UPDATE ON kegiatan_khusus
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- Kegiatan yang sudah disahkan terkunci: batas dan targetnya dipakai menilai.
CREATE FUNCTION kegiatan_khusus_terkunci() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'disahkan' THEN
    RAISE EXCEPTION 'Kegiatan khusus sudah disahkan dan terkunci.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;

CREATE TRIGGER kegiatan_khusus_kunci BEFORE UPDATE OR DELETE ON kegiatan_khusus
FOR EACH ROW EXECUTE FUNCTION kegiatan_khusus_terkunci();

-- 3. Rincian tahapan OPD di bawah satu langkah Instrumen (catatan kerja, tidak dinilai).
CREATE TABLE rincian_tahapan (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun smallint NOT NULL REFERENCES periode(tahun),
  opd_id        uuid NOT NULL REFERENCES opd(id),
  langkah_id    uuid NOT NULL REFERENCES katalog_langkah(id),
  urutan        integer NOT NULL,
  uraian        text NOT NULL,
  tanggal       date,
  dibuat_oleh   uuid NOT NULL REFERENCES pengguna(id),
  dibuat_pada   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rincian_tahapan_uraian CHECK (length(trim(uraian)) > 0)
);

CREATE INDEX rincian_tahapan_idx ON rincian_tahapan (periode_tahun, opd_id, langkah_id, urutan);

-- 4. Isian realisasi untuk langkah Instrumen ATAU kegiatan khusus.
ALTER TABLE realisasi ADD COLUMN kegiatan_id uuid REFERENCES kegiatan_khusus(id);
ALTER TABLE realisasi ADD CONSTRAINT realisasi_satu_langkah CHECK ((langkah_id IS NULL) <> (kegiatan_id IS NULL));
CREATE UNIQUE INDEX realisasi_unik_kegiatan ON realisasi (periode_tahun, opd_id, kegiatan_id, kejadian) WHERE kegiatan_id IS NOT NULL;

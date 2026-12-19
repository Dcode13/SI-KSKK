-- Rencana aksi OPD (Form KSKK OPD) dan padanannya ke katalog Instrumen.
-- Keputusan 0001: Instrumen patokan. Langkah OPD yang berpadanan dinilai dengan batas dan target
-- Instrumen; langkah tanpa padanan dinilai dengan batas dan target Form OPD setelah disahkan.

CREATE TABLE rencana_aksi (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun  smallint NOT NULL REFERENCES periode(tahun),
  opd_id         uuid NOT NULL REFERENCES opd(id),
  status         text NOT NULL DEFAULT 'draf',
  berkas_nama    text NOT NULL,
  sha256         text NOT NULL,
  diimpor_oleh   uuid NOT NULL REFERENCES pengguna(id),
  diimpor_pada   timestamptz NOT NULL DEFAULT now(),
  disahkan_oleh  uuid REFERENCES pengguna(id),
  disahkan_pada  timestamptz,
  diubah_pada    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rencana_aksi_unik UNIQUE (periode_tahun, opd_id),
  CONSTRAINT rencana_aksi_status CHECK (status IN ('draf', 'disahkan')),
  CONSTRAINT rencana_aksi_sah_lengkap CHECK (status = 'draf' OR (disahkan_oleh IS NOT NULL AND disahkan_pada IS NOT NULL))
);

CREATE TRIGGER rencana_aksi_diubah_pada BEFORE UPDATE ON rencana_aksi
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

CREATE TABLE rencana_aksi_langkah (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rencana_id       uuid NOT NULL REFERENCES rencana_aksi(id) ON DELETE CASCADE,
  -- Dimensi lembar Form. Bila berpadanan, dimensi tampil dan nilai mengikuti katalog (0001 butir 4).
  dimensi_no       smallint NOT NULL REFERENCES dimensi(no),
  lembar           text NOT NULL,
  baris            integer NOT NULL,
  urutan           integer NOT NULL,
  grup_kode        text,
  grup_judul       text,
  kode             text,
  langkah          text NOT NULL,
  variabel         text,
  sumber_bukti     text,
  batas_teks       text,                  -- teks asli bila batas tidak terbaca sebagai tanggal
  batas_opd        date,
  target_ketepatan text,
  padanan_id       uuid REFERENCES katalog_langkah(id),
  usulan_id        uuid REFERENCES katalog_langkah(id),
  usulan_skor      real,
  CONSTRAINT rencana_aksi_langkah_urutan UNIQUE (rencana_id, urutan),
  -- Satu langkah katalog paling banyak dipadankan dengan satu langkah OPD.
  CONSTRAINT rencana_aksi_langkah_padanan_unik UNIQUE (rencana_id, padanan_id)
);

CREATE INDEX rencana_aksi_langkah_rencana_idx ON rencana_aksi_langkah (rencana_id);

-- Rencana aksi yang sudah disahkan terkunci: langkahnya tidak boleh diubah atau dihapus.
CREATE FUNCTION rencana_aksi_langkah_terkunci() RETURNS trigger AS $$
DECLARE st text;
BEGIN
  SELECT status INTO st FROM rencana_aksi WHERE id = COALESCE(OLD.rencana_id, NEW.rencana_id);
  IF st = 'disahkan' THEN
    RAISE EXCEPTION 'Rencana aksi sudah disahkan; langkahnya terkunci.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;

CREATE TRIGGER rencana_aksi_langkah_kunci
BEFORE INSERT OR UPDATE OR DELETE ON rencana_aksi_langkah
FOR EACH ROW EXECUTE FUNCTION rencana_aksi_langkah_terkunci();

-- Isian realisasi kini bisa untuk langkah katalog ATAU langkah khusus OPD.
ALTER TABLE realisasi ALTER COLUMN langkah_id DROP NOT NULL;
ALTER TABLE realisasi ADD COLUMN ra_langkah_id uuid REFERENCES rencana_aksi_langkah(id);
ALTER TABLE realisasi ADD CONSTRAINT realisasi_satu_langkah CHECK ((langkah_id IS NULL) <> (ra_langkah_id IS NULL));
ALTER TABLE realisasi DROP CONSTRAINT realisasi_unik;
CREATE UNIQUE INDEX realisasi_unik_katalog ON realisasi (periode_tahun, opd_id, langkah_id, kejadian) WHERE langkah_id IS NOT NULL;
CREATE UNIQUE INDEX realisasi_unik_opd ON realisasi (periode_tahun, opd_id, ra_langkah_id, kejadian) WHERE ra_langkah_id IS NOT NULL;

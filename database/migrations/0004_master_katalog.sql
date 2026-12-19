-- Master: koordinator dimensi (SK.104.V.2026), katalog Instrumen Monev KSKK, periode tahun kerja.
-- Keputusan: docs/keputusan/0001-instrumen-sebagai-patokan.md

-- Koordinator dimensi menurut Lampiran SK Tim Pengendali (jabatan, bukan orang).
ALTER TABLE dimensi ADD COLUMN koordinator text;

UPDATE dimensi SET koordinator = CASE no
  WHEN 1 THEN 'Kepala Bappeda'
  WHEN 2 THEN 'Kaban Keuangan'
  WHEN 3 THEN 'Kabag PBJ'
  WHEN 4 THEN 'Asisten Pemerintahan dan Kesra'
  WHEN 5 THEN 'Kepala BKPP'
  WHEN 6 THEN 'Kaban Keuangan'
  WHEN 7 THEN 'Asisten Administrasi dan Umum'
  WHEN 8 THEN 'Inspektur Daerah'
  WHEN 9 THEN 'Kepala Bappeda'
END;

-- Satu impor berkas Instrumen = satu versi. Draf bisa dihapus; versi berlaku dipakai periode.
CREATE TABLE katalog_versi (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama           text NOT NULL,
  dasar_hukum    text,
  berkas_nama    text NOT NULL,
  berkas_sha256  text NOT NULL UNIQUE,
  status         text NOT NULL DEFAULT 'draf',
  diimpor_oleh   uuid REFERENCES pengguna(id),
  ditetapkan_pada timestamptz,
  dibuat_pada    timestamptz NOT NULL DEFAULT now(),
  diubah_pada    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT katalog_versi_status CHECK (status IN ('draf', 'berlaku', 'arsip')),
  CONSTRAINT katalog_versi_nama_isi CHECK (length(btrim(nama)) > 0),
  CONSTRAINT katalog_versi_tetap CHECK ((status = 'draf') = (ditetapkan_pada IS NULL))
);

-- Paling banyak satu versi berlaku pada satu waktu.
CREATE UNIQUE INDEX katalog_versi_satu_berlaku ON katalog_versi ((true)) WHERE status = 'berlaku';

CREATE TRIGGER katalog_versi_diubah_pada BEFORE UPDATE ON katalog_versi
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- Subbab per dimensi, mis. "A. RPJMD". Kode boleh kosong (Dim.6 tanpa huruf).
CREATE TABLE katalog_subbab (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  versi_id    uuid NOT NULL REFERENCES katalog_versi(id) ON DELETE CASCADE,
  dimensi_no  smallint NOT NULL REFERENCES dimensi(no),
  urutan      integer NOT NULL,
  kode        text,
  judul       text NOT NULL,
  CONSTRAINT katalog_subbab_urutan_unik UNIQUE (versi_id, dimensi_no, urutan)
);

-- Langkah standar. Teks asli Instrumen disimpan apa adanya; aturan_batas adalah
-- hasil uraian otomatis (lihat src/modules/master/aturan-batas.ts) yang bisa
-- dikoreksi Sekretariat selama versi masih draf.
CREATE TABLE katalog_langkah (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  versi_id          uuid NOT NULL REFERENCES katalog_versi(id) ON DELETE CASCADE,
  subbab_id         uuid NOT NULL REFERENCES katalog_subbab(id) ON DELETE CASCADE,
  dimensi_no        smallint NOT NULL REFERENCES dimensi(no),
  urutan            integer NOT NULL,
  no_asli           text,
  langkah           text NOT NULL,
  variabel          text,
  sumber_bukti      text,
  batas_teks        text,
  target_ketepatan  text,
  jenis_batas       text NOT NULL,
  aturan_batas      jsonb NOT NULL,
  pelaksana         text NOT NULL DEFAULT 'belum_ditentukan',
  CONSTRAINT katalog_langkah_urutan_unik UNIQUE (versi_id, dimensi_no, urutan),
  CONSTRAINT katalog_langkah_isi CHECK (length(btrim(langkah)) > 0),
  CONSTRAINT katalog_langkah_jenis CHECK (jenis_batas IN
    ('tanggal_ta', 'relatif_peristiwa', 'berkala', 'berkelanjutan', 'bersyarat', 'belum_dipetakan')),
  CONSTRAINT katalog_langkah_jenis_cocok CHECK (aturan_batas->>'jenis' = jenis_batas),
  CONSTRAINT katalog_langkah_pelaksana CHECK (pelaksana IN
    ('semua_opd', 'opd_tertentu', 'kabupaten', 'belum_ditentukan'))
);

CREATE INDEX katalog_langkah_versi_dimensi_idx ON katalog_langkah (versi_id, dimensi_no, urutan);

-- Tahun kerja: tahun kalender kegiatan KSKK. Dalam tahun kerja K, langkah "N-1"
-- menyangkut TA K+1, "tahun berjalan" TA K, dan "setelah TA berakhir" TA K-1.
CREATE TABLE periode (
  tahun             smallint PRIMARY KEY,
  katalog_versi_id  uuid REFERENCES katalog_versi(id),
  status            text NOT NULL DEFAULT 'persiapan',
  catatan           text,
  dibuat_pada       timestamptz NOT NULL DEFAULT now(),
  diubah_pada       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT periode_tahun_rentang CHECK (tahun BETWEEN 2020 AND 2100),
  CONSTRAINT periode_status CHECK (status IN ('persiapan', 'berjalan', 'ditutup')),
  CONSTRAINT periode_berjalan_butuh_katalog CHECK (status = 'persiapan' OR katalog_versi_id IS NOT NULL)
);

-- Paling banyak satu periode berjalan.
CREATE UNIQUE INDEX periode_satu_berjalan ON periode ((true)) WHERE status = 'berjalan';

CREATE TRIGGER periode_diubah_pada BEFORE UPDATE ON periode
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- 0002 Master dasar: perangkat daerah (OPD) dan sembilan dimensi KSKK.
-- Dibutuhkan lebih awal karena peran pengguna terikat ke OPD atau dimensi.
-- Kolom tambahan untuk modul master (PRD M2) menyusul di migrasi modul master.

CREATE TABLE opd (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kode         text NOT NULL UNIQUE,      -- mis. 'dkp'
  nama         text NOT NULL,
  singkatan    text,
  aktif        boolean NOT NULL DEFAULT true,
  dibuat_pada  timestamptz NOT NULL DEFAULT now(),
  diubah_pada  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opd_kode_format CHECK (kode ~ '^[a-z0-9-]{2,30}$'),
  CONSTRAINT opd_nama_isi CHECK (length(btrim(nama)) > 0)
);

CREATE TRIGGER opd_diubah_pada BEFORE UPDATE ON opd
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- Sembilan dimensi ditetapkan Perbup/Instrumen Monev, jadi diisi di migrasi.
CREATE TABLE dimensi (
  no     smallint PRIMARY KEY,
  nama   text NOT NULL,
  aktif  boolean NOT NULL DEFAULT true,
  CONSTRAINT dimensi_no_rentang CHECK (no BETWEEN 1 AND 9)
);

INSERT INTO dimensi (no, nama) VALUES
  (1, 'Perencanaan dan Data'),
  (2, 'Penganggaran'),
  (3, 'Pengadaan Barang dan Jasa'),
  (4, 'Pelayanan Publik'),
  (5, 'Manajemen ASN'),
  (6, 'Pengelolaan Barang Milik Daerah'),
  (7, 'Optimalisasi Pendapatan Asli Daerah'),
  (8, 'Optimalisasi APIP pada Pencegahan'),
  (9, 'Pelaporan');

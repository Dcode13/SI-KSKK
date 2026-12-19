-- 0003 Pengguna, peran berikut cakupannya, sesi, dan percobaan masuk (PRD M1).

CREATE TABLE pengguna (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nip                text UNIQUE,                    -- 18 digit; boleh kosong untuk non-ASN
  username           text NOT NULL UNIQUE,           -- selalu huruf kecil
  nama               text NOT NULL,
  jabatan            text,
  email              text,
  no_hp              text,
  hash_sandi         text NOT NULL,                  -- Argon2id
  wajib_ganti_sandi  boolean NOT NULL DEFAULT true,  -- akun baru / setelah reset
  aktif              boolean NOT NULL DEFAULT true,
  gagal_masuk        integer NOT NULL DEFAULT 0,
  terkunci_sampai    timestamptz,
  sandi_diubah_pada  timestamptz,
  dibuat_pada        timestamptz NOT NULL DEFAULT now(),
  diubah_pada        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pengguna_nip_format CHECK (nip IS NULL OR nip ~ '^[0-9]{18}$'),
  CONSTRAINT pengguna_username_format CHECK (username ~ '^[a-z0-9._-]{3,40}$'),
  CONSTRAINT pengguna_nama_isi CHECK (length(btrim(nama)) > 0),
  CONSTRAINT pengguna_gagal_nonneg CHECK (gagal_masuk >= 0)
);

CREATE TRIGGER pengguna_diubah_pada BEFORE UPDATE ON pengguna
FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- Satu akun dapat memegang beberapa peran; satu baris per peran per cakupan.
-- Koordinator dengan dua dimensi = dua baris (mis. Kepala Bappeda: D1 dan D9).
CREATE TABLE peran_pengguna (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pengguna_id  uuid NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  peran        text NOT NULL,
  opd_id       uuid REFERENCES opd(id),
  dimensi_no   smallint REFERENCES dimensi(no),
  aktif        boolean NOT NULL DEFAULT true,
  dibuat_pada  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT peran_kode CHECK (peran IN
    ('pengarah', 'ketua', 'sekretaris', 'sekretariat', 'koordinator', 'kepala_opd', 'operator')),
  -- Peran OPD wajib terikat ke satu OPD; peran lain tidak boleh.
  CONSTRAINT peran_cakupan_opd CHECK ((peran IN ('kepala_opd', 'operator')) = (opd_id IS NOT NULL)),
  -- Koordinator wajib terikat ke satu dimensi; peran lain tidak boleh.
  CONSTRAINT peran_cakupan_dimensi CHECK ((peran = 'koordinator') = (dimensi_no IS NOT NULL)),
  CONSTRAINT peran_unik UNIQUE NULLS NOT DISTINCT (pengguna_id, peran, opd_id, dimensi_no)
);

CREATE INDEX peran_pengguna_pengguna_idx ON peran_pengguna (pengguna_id) WHERE aktif;

-- Sesi masuk. Cookie hanya berisi token acak; yang disimpan hanya hash SHA-256-nya,
-- sehingga isi tabel ini tidak bisa dipakai untuk masuk bila bocor.
CREATE TABLE sesi (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pengguna_id      uuid NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  hash_token       bytea NOT NULL UNIQUE,
  peran_aktif      text,
  dibuat_pada      timestamptz NOT NULL DEFAULT now(),
  aktif_terakhir   timestamptz NOT NULL DEFAULT now(),
  kedaluwarsa_pada timestamptz NOT NULL,
  dicabut_pada     timestamptz,
  alasan_cabut     text,
  ip               text,
  user_agent       text,
  CONSTRAINT sesi_hash_panjang CHECK (octet_length(hash_token) = 32),
  CONSTRAINT sesi_peran_kode CHECK (peran_aktif IS NULL OR peran_aktif IN
    ('pengarah', 'ketua', 'sekretaris', 'sekretariat', 'koordinator', 'kepala_opd', 'operator'))
);

CREATE INDEX sesi_pengguna_aktif_idx ON sesi (pengguna_id) WHERE dicabut_pada IS NULL;

-- Percobaan masuk, untuk batas percobaan per IP dan jejak keamanan.
CREATE TABLE percobaan_masuk (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  waktu     timestamptz NOT NULL DEFAULT now(),
  pengenal  text NOT NULL,            -- NIP/username yang diketik (dipotong 60 karakter)
  ip        text,
  berhasil  boolean NOT NULL
);

CREATE INDEX percobaan_masuk_ip_idx ON percobaan_masuk (ip, waktu DESC) WHERE NOT berhasil;
CREATE INDEX percobaan_masuk_waktu_idx ON percobaan_masuk (waktu DESC);

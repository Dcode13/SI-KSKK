-- 0001 Inti: fungsi bersama dan log audit.
-- Aturan: berkas migrasi yang sudah diterapkan TIDAK BOLEH diubah. Perubahan
-- selalu berupa berkas baru. scripts/migrate.ts menolak berjalan bila isi
-- berkas lama berubah (checksum).

-- Mengisi kolom diubah_pada otomatis.
CREATE OR REPLACE FUNCTION set_diubah_pada() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.diubah_pada := now();
  RETURN NEW;
END;
$$;

-- Menolak UPDATE/DELETE pada tabel yang hanya boleh ditambah (PRD 9: audit tidak bisa dihapus).
CREATE OR REPLACE FUNCTION tolak_ubah_hapus() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Tabel % hanya boleh ditambah, tidak boleh diubah atau dihapus', TG_TABLE_NAME
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

-- Log audit (PRD M14 F14.4): siapa mengubah apa dan kapan.
CREATE TABLE log_audit (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  waktu        timestamptz NOT NULL DEFAULT now(),
  pengguna_id  uuid,                  -- kosong untuk aksi sistem / percobaan masuk akun tak dikenal
  peran        text,                  -- peran aktif saat aksi
  aksi         text NOT NULL,         -- mis. 'autentikasi.masuk', 'penilaian.tetapkan'
  entitas      text,                  -- mis. 'realisasi'
  entitas_id   text,
  data_lama    jsonb,
  data_baru    jsonb,
  ip           text,
  CONSTRAINT log_audit_aksi_format CHECK (aksi ~ '^[a-z_-]+\.[a-z_-]+$')
);

CREATE INDEX log_audit_waktu_idx ON log_audit (waktu DESC);
CREATE INDEX log_audit_pengguna_idx ON log_audit (pengguna_id, waktu DESC);
CREATE INDEX log_audit_entitas_idx ON log_audit (entitas, entitas_id);

CREATE TRIGGER log_audit_hanya_tambah
BEFORE UPDATE OR DELETE ON log_audit
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus();

-- 0013 Peran admin: mengelola akun (termasuk akun Tim), tanpa peran penilaian (keputusan 0006).

ALTER TABLE peran_pengguna DROP CONSTRAINT peran_kode;
ALTER TABLE peran_pengguna ADD CONSTRAINT peran_kode CHECK (peran IN
  ('pengarah', 'ketua', 'sekretaris', 'sekretariat', 'koordinator', 'kepala_opd', 'operator', 'admin'));

ALTER TABLE sesi DROP CONSTRAINT sesi_peran_kode;
ALTER TABLE sesi ADD CONSTRAINT sesi_peran_kode CHECK (peran_aktif IS NULL OR peran_aktif IN
  ('pengarah', 'ketua', 'sekretaris', 'sekretariat', 'koordinator', 'kepala_opd', 'operator', 'admin'));

-- Admin tidak boleh merangkap: pengelola akun tidak ikut mengisi, memeriksa, atau menilai.
CREATE FUNCTION cek_admin_tunggal() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM peran_pengguna p
    WHERE p.pengguna_id = NEW.pengguna_id AND p.id <> NEW.id
      AND (p.peran = 'admin' OR NEW.peran = 'admin')
  ) THEN
    RAISE EXCEPTION 'peran admin tidak boleh dirangkap dengan peran lain' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER peran_admin_tunggal BEFORE INSERT OR UPDATE ON peran_pengguna
FOR EACH ROW EXECUTE FUNCTION cek_admin_tunggal();

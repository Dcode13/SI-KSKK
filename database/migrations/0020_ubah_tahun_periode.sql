-- 0020 Ubah tahun periode: Sekretariat bisa memindah periode (persiapan/berjalan) ke tahun lain
-- beserta seluruh datanya, mis. periode yang telanjur dibuat dengan tahun yang salah.
--
-- Data di bawah periode mengikuti lewat ON UPDATE CASCADE. Kunci data final tetap berlaku
-- (isian terverifikasi, kegiatan khusus disahkan, rekomendasi hanya-tambah), kecuali bila
-- SATU-SATUNYA perubahan baris adalah periode_tahun lama -> baru DAN transaksi ditandai
-- kskk.ubah_tahun = '<lama>:<baru>'. Tanda itu hanya dipasang oleh layanan master.ubahTahunPeriode.

-- 1. Kunci asing ke periode ikut berpindah saat tahun periode diubah.
ALTER TABLE realisasi
  DROP CONSTRAINT realisasi_periode_tahun_fkey,
  ADD CONSTRAINT realisasi_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;
ALTER TABLE kegiatan_khusus
  DROP CONSTRAINT kegiatan_khusus_periode_tahun_fkey,
  ADD CONSTRAINT kegiatan_khusus_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;
ALTER TABLE rincian_tahapan
  DROP CONSTRAINT rincian_tahapan_periode_tahun_fkey,
  ADD CONSTRAINT rincian_tahapan_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;
ALTER TABLE rekomendasi_langkah
  DROP CONSTRAINT rekomendasi_langkah_periode_tahun_fkey,
  ADD CONSTRAINT rekomendasi_langkah_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;
ALTER TABLE masalah
  DROP CONSTRAINT masalah_periode_tahun_fkey,
  ADD CONSTRAINT masalah_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;
ALTER TABLE rekomendasi_bupati
  DROP CONSTRAINT rekomendasi_bupati_periode_tahun_fkey,
  ADD CONSTRAINT rekomendasi_bupati_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;
ALTER TABLE arahan
  DROP CONSTRAINT arahan_periode_tahun_fkey,
  ADD CONSTRAINT arahan_periode_tahun_fkey FOREIGN KEY (periode_tahun) REFERENCES periode(tahun) ON UPDATE CASCADE;

-- 2. Apakah perubahan baris hanya memindah periode_tahun sesuai tanda transaksi?
CREATE FUNCTION hanya_pindah_tahun(lama jsonb, baru jsonb) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    current_setting('kskk.ubah_tahun', true) = (lama ->> 'periode_tahun') || ':' || (baru ->> 'periode_tahun')
    AND (lama - 'periode_tahun' - 'diubah_pada') = (baru - 'periode_tahun' - 'diubah_pada'),
    false
  )
$$;
-- Hanya dipanggil trigger (sebagai pemilik tabel); tidak dibuka lewat API Supabase (lihat 0018).
REVOKE EXECUTE ON FUNCTION hanya_pindah_tahun(jsonb, jsonb) FROM PUBLIC;

-- 3. Kunci yang mengizinkan pemindahan tahun saja.
CREATE OR REPLACE FUNCTION realisasi_final() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'terverifikasi' THEN
    IF TG_OP = 'UPDATE' AND hanya_pindah_tahun(to_jsonb(OLD), to_jsonb(NEW)) THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Isian sudah terverifikasi dan final.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION kegiatan_khusus_terkunci() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'disahkan' THEN
    IF TG_OP = 'UPDATE' AND hanya_pindah_tahun(to_jsonb(OLD), to_jsonb(NEW)) THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Kegiatan khusus sudah disahkan dan terkunci.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;

CREATE FUNCTION tolak_ubah_hapus_kecuali_pindah_tahun() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND hanya_pindah_tahun(to_jsonb(OLD), to_jsonb(NEW)) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Tabel % hanya boleh ditambah, tidak boleh diubah atau dihapus', TG_TABLE_NAME
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

DROP TRIGGER rekomendasi_langkah_hanya_tambah ON rekomendasi_langkah;
CREATE TRIGGER rekomendasi_langkah_hanya_tambah BEFORE UPDATE OR DELETE ON rekomendasi_langkah
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus_kecuali_pindah_tahun();

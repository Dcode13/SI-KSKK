-- Penetapan nilai oleh Sekretaris Tim (ST-07, ST-08, PN-03, PN-04; SK.104.V.2026 diktum KETIGA huruf C).
-- Nilai dibekukan saat penetapan supaya tidak berubah bila katalog/peristiwa berubah kemudian.

ALTER TABLE realisasi
  ADD COLUMN skor_kecepatan    smallint,        -- null bila batas tidak bisa dihitung (mis. berkelanjutan)
  ADD COLUMN ketepatan_akhir   smallint,
  ADD COLUMN nilai_langkah     numeric(5, 2),
  -- Masuk nilai KSKK? false untuk kegiatan khusus OPD (keputusan 0004).
  ADD COLUMN dinilai           boolean,
  ADD COLUMN catatan_penetapan text,
  ADD COLUMN ditetapkan_oleh   uuid REFERENCES pengguna(id),
  ADD COLUMN ditetapkan_pada   timestamptz,
  -- Catatan Sekretaris saat mengembalikan ke Sekretariat (ST-07); dihapus saat diteruskan lagi.
  ADD COLUMN catatan_sekretaris text;

ALTER TABLE realisasi
  ADD CONSTRAINT realisasi_skor_kecepatan CHECK (skor_kecepatan IS NULL OR skor_kecepatan IN (0, 50, 100)),
  ADD CONSTRAINT realisasi_ketepatan_akhir CHECK (ketepatan_akhir IS NULL OR ketepatan_akhir IN (0, 50, 100)),
  ADD CONSTRAINT realisasi_nilai_langkah CHECK (nilai_langkah IS NULL OR nilai_langkah BETWEEN 0 AND 100),
  ADD CONSTRAINT realisasi_ditetapkan_lengkap CHECK (
    status <> 'terverifikasi'
    OR (ketepatan_akhir IS NOT NULL AND nilai_langkah IS NOT NULL AND dinilai IS NOT NULL AND ditetapkan_oleh IS NOT NULL AND ditetapkan_pada IS NOT NULL)
  );

-- ST-08: terverifikasi adalah status final; isian dan buktinya tidak boleh diubah lagi.
CREATE FUNCTION realisasi_final() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'terverifikasi' THEN
    RAISE EXCEPTION 'Isian sudah terverifikasi dan final.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;

CREATE TRIGGER realisasi_final BEFORE UPDATE OR DELETE ON realisasi
FOR EACH ROW EXECUTE FUNCTION realisasi_final();

CREATE FUNCTION realisasi_bukti_final() RETURNS trigger AS $$
DECLARE st text;
BEGIN
  SELECT status INTO st FROM realisasi WHERE id = COALESCE(NEW.realisasi_id, OLD.realisasi_id);
  IF st = 'terverifikasi' THEN
    RAISE EXCEPTION 'Bukti isian yang sudah terverifikasi tidak boleh diubah.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;

CREATE TRIGGER realisasi_bukti_final BEFORE INSERT OR UPDATE OR DELETE ON realisasi_bukti
FOR EACH ROW EXECUTE FUNCTION realisasi_bukti_final();

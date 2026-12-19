-- Pelaksana langkah katalog: OPD mana yang wajib melaksanakan langkah berpelaksana 'opd_tertentu'.
-- Kolom katalog_langkah.pelaksana sudah ada sejak 0004.

CREATE TABLE katalog_langkah_opd (
  langkah_id  uuid NOT NULL REFERENCES katalog_langkah(id) ON DELETE CASCADE,
  opd_id      uuid NOT NULL REFERENCES opd(id),
  PRIMARY KEY (langkah_id, opd_id)
);

CREATE INDEX katalog_langkah_opd_opd_idx ON katalog_langkah_opd (opd_id);

-- Baris pemetaan hanya boleh ada untuk langkah berpelaksana 'opd_tertentu'.
CREATE OR REPLACE FUNCTION cek_langkah_opd_tertentu() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT pelaksana FROM katalog_langkah WHERE id = NEW.langkah_id) <> 'opd_tertentu' THEN
    RAISE EXCEPTION 'OPD pelaksana hanya untuk langkah berpelaksana opd_tertentu'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER katalog_langkah_opd_cek BEFORE INSERT OR UPDATE ON katalog_langkah_opd
FOR EACH ROW EXECUTE FUNCTION cek_langkah_opd_tertentu();

-- Bila pelaksana diubah dari 'opd_tertentu' ke yang lain, pemetaan OPD-nya ikut dihapus.
CREATE OR REPLACE FUNCTION bersihkan_langkah_opd() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.pelaksana <> 'opd_tertentu' THEN
    DELETE FROM katalog_langkah_opd WHERE langkah_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER katalog_langkah_pelaksana_bersih AFTER UPDATE OF pelaksana ON katalog_langkah
FOR EACH ROW WHEN (OLD.pelaksana IS DISTINCT FROM NEW.pelaksana) EXECUTE FUNCTION bersihkan_langkah_opd();

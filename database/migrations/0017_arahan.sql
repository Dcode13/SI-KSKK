-- 0017 Arahan Ketua Tim (Sekda) kepada pelaksana (KM-07, AR-01 s.d. AR-05; keputusan 0009).

CREATE TABLE arahan (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Satu kiriman ke beberapa penerima = beberapa baris dengan grup sama; tiap penerima punya status sendiri.
  grup_id         uuid NOT NULL,
  periode_tahun   smallint NOT NULL REFERENCES periode(tahun),
  penerima        text NOT NULL,
  dimensi_no      smallint REFERENCES dimensi(no),
  opd_id          uuid REFERENCES opd(id),
  rekomendasi_id  uuid REFERENCES rekomendasi_bupati(id),
  judul           text NOT NULL,
  isi             text NOT NULL,
  tenggat         date NOT NULL,
  status          text NOT NULL DEFAULT 'terbuka',
  versi           integer NOT NULL DEFAULT 1 CHECK (versi >= 1),
  dibuat_oleh     uuid NOT NULL REFERENCES pengguna(id),
  dibuat_pada     timestamptz NOT NULL DEFAULT now(),
  diubah_pada     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT arahan_penerima CHECK (penerima IN ('koordinator', 'sekretaris', 'sekretariat', 'opd')),
  CONSTRAINT arahan_cakupan CHECK ((penerima = 'koordinator') = (dimensi_no IS NOT NULL) AND (penerima = 'opd') = (opd_id IS NOT NULL)),
  CONSTRAINT arahan_status CHECK (status IN ('terbuka', 'dilaporkan', 'selesai', 'dibatalkan')),
  CONSTRAINT arahan_isi CHECK (length(btrim(judul)) >= 5 AND length(btrim(isi)) >= 10),
  CONSTRAINT arahan_penerima_unik UNIQUE NULLS NOT DISTINCT (grup_id, penerima, dimensi_no, opd_id)
);
CREATE INDEX arahan_penerima_idx ON arahan (penerima, status);
CREATE INDEX arahan_rekomendasi_idx ON arahan (rekomendasi_id) WHERE rekomendasi_id IS NOT NULL;
CREATE TRIGGER arahan_diubah_pada BEFORE UPDATE ON arahan FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- K-6: hanya yang sudah dilaporkan yang bisa selesai; selesai dan dibatalkan adalah akhir.
CREATE FUNCTION cek_status_arahan() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('selesai', 'dibatalkan') THEN
    RAISE EXCEPTION 'arahan yang sudah % tidak bisa diubah', OLD.status USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.status = 'selesai' AND OLD.status <> 'dilaporkan' THEN
    RAISE EXCEPTION 'arahan harus dilaporkan penerima sebelum ditutup' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER arahan_status_sah BEFORE UPDATE ON arahan FOR EACH ROW EXECUTE FUNCTION cek_status_arahan();

CREATE TABLE jejak_arahan (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  arahan_id    uuid NOT NULL REFERENCES arahan(id),
  waktu        timestamptz NOT NULL DEFAULT now(),
  pengguna_id  uuid NOT NULL REFERENCES pengguna(id),
  peran        text NOT NULL,
  aksi         text NOT NULL,
  catatan      text,
  berkas_id    uuid REFERENCES berkas(id)
);
CREATE INDEX jejak_arahan_idx ON jejak_arahan (arahan_id, id);
CREATE INDEX jejak_arahan_berkas_idx ON jejak_arahan (berkas_id) WHERE berkas_id IS NOT NULL;
CREATE TRIGGER jejak_arahan_hanya_tambah BEFORE UPDATE OR DELETE ON jejak_arahan
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus();

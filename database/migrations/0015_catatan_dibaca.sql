-- 0015 Tanda sudah dibaca untuk catatan Koordinator (masalah dan rekomendasi), per akun OPD.

-- Versi naik setiap isi yang dilihat OPD atau status masalah berubah, supaya tandanya muncul lagi.
ALTER TABLE masalah ADD COLUMN versi integer NOT NULL DEFAULT 1 CHECK (versi >= 1);

CREATE TABLE catatan_dibaca (
  pengguna_id     uuid NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  masalah_id      uuid REFERENCES masalah(id) ON DELETE CASCADE,
  rekomendasi_id  uuid REFERENCES rekomendasi_langkah(id) ON DELETE CASCADE,
  versi           integer NOT NULL,
  dibaca_pada     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT catatan_dibaca_satu CHECK (num_nonnulls(masalah_id, rekomendasi_id) = 1),
  CONSTRAINT catatan_dibaca_unik UNIQUE NULLS NOT DISTINCT (pengguna_id, masalah_id, rekomendasi_id)
);

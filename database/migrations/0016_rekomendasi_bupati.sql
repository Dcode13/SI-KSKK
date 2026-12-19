-- 0016 Rekomendasi kebijakan ke Bupati melalui Sekda (SK.104.V.2026 diktum KETIGA D.3 dan KELIMA;
-- aturan HK-01, KO-08, KO-09, KM-01 s.d. KM-08; keputusan 0008).

CREATE TABLE rekomendasi_bupati (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun     smallint NOT NULL REFERENCES periode(tahun),
  dimensi_no        smallint NOT NULL REFERENCES dimensi(no),
  masalah_id        uuid REFERENCES masalah(id),
  isu               text NOT NULL,
  usulan            text NOT NULL,
  urgensi           text NOT NULL,
  -- Keadaan dimensi saat dikirim, dibekukan: capaian, rata-rata, langkah bermasalah, masalah terbuka.
  dasar             jsonb NOT NULL,
  status            text NOT NULL DEFAULT 'di_ketua',
  keputusan         text,
  pernah_diteruskan boolean NOT NULL DEFAULT false,
  versi             integer NOT NULL DEFAULT 1 CHECK (versi >= 1),
  -- Tanda kabar baru yang belum dibuka.
  baru_pengirim     boolean NOT NULL DEFAULT false,
  baru_ketua        boolean NOT NULL DEFAULT false,
  dibuat_oleh       uuid NOT NULL REFERENCES pengguna(id),
  dibuat_pada       timestamptz NOT NULL DEFAULT now(),
  diubah_pada       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rekomendasi_bupati_urgensi CHECK (urgensi IN ('biasa', 'segera', 'sangat_segera')),
  CONSTRAINT rekomendasi_bupati_status CHECK (status IN
    ('di_ketua', 'ditindaklanjuti', 'dirapatkan', 'di_pengarah', 'diputuskan', 'kajian', 'diarsipkan', 'ditarik')),
  CONSTRAINT rekomendasi_bupati_isi CHECK (length(btrim(isu)) >= 5 AND length(btrim(usulan)) >= 10),
  -- HK-01: tidak ada yang sampai ke Pengarah tanpa diteruskan Ketua.
  CONSTRAINT rekomendasi_bupati_lewat_ketua CHECK (pernah_diteruskan OR status NOT IN ('di_pengarah', 'diputuskan', 'kajian')),
  CONSTRAINT rekomendasi_bupati_keputusan CHECK (keputusan IS NULL OR keputusan IN ('setuju', 'setuju_catatan', 'tolak', 'kajian')),
  CONSTRAINT rekomendasi_bupati_putus CHECK (
    (status <> 'diputuskan' OR keputusan IN ('setuju', 'setuju_catatan', 'tolak')) AND (status <> 'kajian' OR keputusan = 'kajian'))
);
CREATE INDEX rekomendasi_bupati_dimensi_idx ON rekomendasi_bupati (dimensi_no, status);
CREATE TRIGGER rekomendasi_bupati_diubah_pada BEFORE UPDATE ON rekomendasi_bupati FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

-- Jejak lengkap: kirim, disposisi Sekda, keputusan Bupati, kajian; beserta catatan dan satu lampiran.
CREATE TABLE jejak_rekomendasi (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rekomendasi_id  uuid NOT NULL REFERENCES rekomendasi_bupati(id),
  waktu           timestamptz NOT NULL DEFAULT now(),
  pengguna_id     uuid NOT NULL REFERENCES pengguna(id),
  peran           text NOT NULL,
  aksi            text NOT NULL,
  catatan         text,
  berkas_id       uuid REFERENCES berkas(id)
);
CREATE INDEX jejak_rekomendasi_idx ON jejak_rekomendasi (rekomendasi_id, id);
CREATE INDEX jejak_rekomendasi_berkas_idx ON jejak_rekomendasi (berkas_id) WHERE berkas_id IS NOT NULL;
CREATE TRIGGER jejak_rekomendasi_hanya_tambah BEFORE UPDATE OR DELETE ON jejak_rekomendasi
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus();

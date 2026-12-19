-- 0014 Koordinator dimensi (SK.104.V.2026 diktum KETIGA huruf D; aturan KO-01 s.d. KO-05).

-- Rekomendasi per langkah satu OPD. Riwayat bertanggal: hanya bertambah, tidak diubah (KO-02).
CREATE TABLE rekomendasi_langkah (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun  smallint NOT NULL REFERENCES periode(tahun),
  opd_id         uuid NOT NULL REFERENCES opd(id),
  dimensi_no     smallint NOT NULL REFERENCES dimensi(no),
  langkah_id     uuid REFERENCES katalog_langkah(id),
  kegiatan_id    uuid REFERENCES kegiatan_khusus(id),
  isi            text NOT NULL,
  dibuat_oleh    uuid NOT NULL REFERENCES pengguna(id),
  dibuat_pada    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rekomendasi_satu_langkah CHECK (num_nonnulls(langkah_id, kegiatan_id) = 1),
  CONSTRAINT rekomendasi_isi CHECK (length(btrim(isi)) >= 10)
);
CREATE INDEX rekomendasi_langkah_opd_idx ON rekomendasi_langkah (periode_tahun, opd_id);
CREATE TRIGGER rekomendasi_langkah_hanya_tambah BEFORE UPDATE OR DELETE ON rekomendasi_langkah
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus();

-- Register masalah per dimensi (KO-04).
CREATE TABLE masalah (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periode_tahun     smallint NOT NULL REFERENCES periode(tahun),
  dimensi_no        smallint NOT NULL REFERENCES dimensi(no),
  judul             text NOT NULL,
  penyebab          text NOT NULL,
  tindak_lanjut     text,
  penanggung_jawab  text,
  tenggat           date,
  lintas_sektor     boolean NOT NULL DEFAULT false,
  status            text NOT NULL DEFAULT 'terbuka',
  hasil             text,
  -- Langkah asal bila dicatat dari pantauan (KO-05).
  asal_opd_id       uuid REFERENCES opd(id),
  asal_langkah_id   uuid REFERENCES katalog_langkah(id),
  asal_kegiatan_id  uuid REFERENCES kegiatan_khusus(id),
  asal_kejadian     smallint,
  dibuat_oleh       uuid NOT NULL REFERENCES pengguna(id),
  dibuat_pada       timestamptz NOT NULL DEFAULT now(),
  diubah_pada       timestamptz NOT NULL DEFAULT now(),
  selesai_pada      timestamptz,
  CONSTRAINT masalah_status CHECK (status IN ('terbuka', 'dalam_penanganan', 'selesai')),
  CONSTRAINT masalah_isi CHECK (length(btrim(judul)) >= 5 AND length(btrim(penyebab)) >= 5),
  -- Penanganan harus punya rencana: apa, siapa, kapan.
  CONSTRAINT masalah_rencana CHECK (status = 'terbuka' OR (tindak_lanjut IS NOT NULL AND penanggung_jawab IS NOT NULL AND tenggat IS NOT NULL)),
  CONSTRAINT masalah_selesai CHECK ((status = 'selesai') = (selesai_pada IS NOT NULL) AND (status <> 'selesai' OR hasil IS NOT NULL)),
  CONSTRAINT masalah_asal CHECK (
    (asal_opd_id IS NULL AND asal_langkah_id IS NULL AND asal_kegiatan_id IS NULL AND asal_kejadian IS NULL)
    OR (asal_opd_id IS NOT NULL AND num_nonnulls(asal_langkah_id, asal_kegiatan_id) = 1 AND asal_kejadian IS NOT NULL))
);
CREATE INDEX masalah_dimensi_idx ON masalah (dimensi_no, status);
-- Satu langkah asal hanya punya satu masalah yang belum selesai.
CREATE UNIQUE INDEX masalah_asal_belum_selesai ON masalah
  (periode_tahun, dimensi_no, asal_opd_id, (coalesce(asal_langkah_id, asal_kegiatan_id)), asal_kejadian)
  WHERE status <> 'selesai' AND asal_opd_id IS NOT NULL;
CREATE TRIGGER masalah_diubah_pada BEFORE UPDATE ON masalah FOR EACH ROW EXECUTE FUNCTION set_diubah_pada();

CREATE TABLE masalah_opd (
  masalah_id  uuid NOT NULL REFERENCES masalah(id) ON DELETE CASCADE,
  opd_id      uuid NOT NULL REFERENCES opd(id),
  PRIMARY KEY (masalah_id, opd_id)
);

CREATE TABLE riwayat_masalah (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  masalah_id   uuid NOT NULL REFERENCES masalah(id),
  waktu        timestamptz NOT NULL DEFAULT now(),
  pengguna_id  uuid REFERENCES pengguna(id),
  aksi         text NOT NULL,
  catatan      text
);
CREATE INDEX riwayat_masalah_idx ON riwayat_masalah (masalah_id, id DESC);
CREATE TRIGGER riwayat_masalah_hanya_tambah BEFORE UPDATE OR DELETE ON riwayat_masalah
FOR EACH ROW EXECUTE FUNCTION tolak_ubah_hapus();

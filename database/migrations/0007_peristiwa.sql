-- Tanggal peristiwa tingkat kabupaten (mis. pelantikan Bupati) sebagai acuan batas relatif.
-- Daftar kunci yang dikenali ada di src/modules/master/peristiwa.ts.
CREATE TABLE peristiwa (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kunci         text NOT NULL,
  tanggal       date NOT NULL,
  catatan       text,
  dicatat_oleh  uuid REFERENCES pengguna(id),
  dibuat_pada   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT peristiwa_unik UNIQUE (kunci, tanggal),
  CONSTRAINT peristiwa_kunci_format CHECK (kunci ~ '^[a-z_]{3,40}$'),
  CONSTRAINT peristiwa_tanggal_wajar CHECK (tanggal BETWEEN DATE '2000-01-01' AND DATE '2100-12-31')
);

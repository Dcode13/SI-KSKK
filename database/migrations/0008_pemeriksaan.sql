-- Pemeriksaan berkas oleh Sekretariat (ST-05, ST-06; docs/ANALISIS-PROTOTIPE.md bagian 3).
-- Sekretariat meneruskan isian ke Sekretaris dengan usulan ketepatan, atau mengembalikannya
-- ke OPD dengan catatan wajib. Riwayat lengkap tetap di riwayat_realisasi.

ALTER TABLE realisasi
  ADD COLUMN usulan_ketepatan smallint,
  ADD COLUMN catatan_periksa  text,
  ADD COLUMN diperiksa_oleh   uuid REFERENCES pengguna(id),
  ADD COLUMN diperiksa_pada   timestamptz,
  -- Catatan pengembalian terakhir, ditampilkan ke OPD (ST-10). Tetap ada setelah OPD mengajukan
  -- ulang, supaya pemeriksa tahu isian ini pernah dikembalikan dan karena apa.
  ADD COLUMN catatan_kembali  text;

ALTER TABLE realisasi
  ADD CONSTRAINT realisasi_usulan_ketepatan CHECK (usulan_ketepatan IS NULL OR usulan_ketepatan IN (0, 50, 100)),
  ADD CONSTRAINT realisasi_diperiksa_lengkap CHECK (
    status NOT IN ('diperiksa', 'terverifikasi')
    OR (usulan_ketepatan IS NOT NULL AND diperiksa_oleh IS NOT NULL AND diperiksa_pada IS NOT NULL)
  ),
  ADD CONSTRAINT realisasi_kembali_bercatatan CHECK (status <> 'dikembalikan' OR catatan_kembali IS NOT NULL);

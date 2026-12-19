-- Rincian tahapan OPD membawa kode, variabel, sumber bukti, dan target dari rencana aksi OPD.
-- Sumber bukti rincian menjadi butir unggahan tambahan pada langkah Instrumen induknya
-- (pilihan pengguna 19 Des 2026). Rincian tetap tidak dinilai terpisah.
ALTER TABLE rincian_tahapan
  ADD COLUMN kode             text,
  ADD COLUMN variabel         text,
  ADD COLUMN sumber_bukti     text,
  ADD COLUMN target_ketepatan text;

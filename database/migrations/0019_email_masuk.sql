-- 0019: email sebagai pengenal masuk, selain NIP dan username (keputusan 0012).
--
-- Kolom email sudah ada sejak 0003 tetapi belum dipakai. Supaya satu email menunjuk tepat
-- satu akun, email disimpan huruf kecil tanpa spasi dan dibuat unik. Panjangnya dibatasi
-- 60 karakter, sama dengan batas isian "pengenal" di halaman masuk.
--
-- Tidak ada tabel baru, jadi RLS (0018) tidak perlu ditambah.

UPDATE pengguna SET email = NULLIF(lower(btrim(email)), '') WHERE email IS NOT NULL;

ALTER TABLE pengguna
  ADD CONSTRAINT pengguna_email_format CHECK (
    email IS NULL OR (
      email = lower(email)
      AND length(email) <= 60
      AND email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$'
    )
  ),
  ADD CONSTRAINT pengguna_email_unik UNIQUE (email);

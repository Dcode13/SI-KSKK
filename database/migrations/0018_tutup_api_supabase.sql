-- 0018: menutup jalur API otomatis Supabase.
--
-- Supabase membuka semua tabel di skema public lewat Data API (PostgREST) untuk peran
-- `anon` dan `authenticated`. Aplikasi ini tidak memakainya: semua akses lewat server, yang
-- memeriksa peran sendiri. Tanpa berkas ini, siapa pun yang memegang kunci publik proyek
-- bisa membaca tabel pengguna, sesi, dan isian OPD.
--
-- RLS dinyalakan tanpa policy: ditolak untuk semua, kecuali pemilik tabel. Jadi aplikasi
-- harus masuk dengan pengguna database yang sama dengan yang menjalankan migrasi.
-- Di PostgreSQL biasa (tanpa peran anon) perilaku aplikasi tidak berubah.
--
-- Tabel baru di migrasi berikutnya wajib ikut ENABLE ROW LEVEL SECURITY (dijaga tes).

DO $$
DECLARE
  t record;
  p text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    FOR p IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
      EXECUTE format('REVOKE ALL ON public.%I FROM %I', t.tablename, p);
    END LOOP;
  END LOOP;

  FOR p IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', p);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', p);
  END LOOP;
END $$;

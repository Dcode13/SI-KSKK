# SI KSKK

Sistem Informasi Pengendalian dan Monev KSKK Kabupaten Gorontalo Utara.
Acuan: PRD SI KSKK v0.2. Arsitektur dan keputusan teknis: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md).

Stack: Next.js 16 (Turbopack) · React 19 · TypeScript · PostgreSQL + Kysely · Tailwind CSS 4 + shadcn/ui · Zod.

## Menjalankan di komputer pengembang

Butuh Node.js 24 dan PostgreSQL (16 ke atas).

1. Pasang paket:

   ```bash
   npm install
   ```

2. Buat dua database, satu untuk pengembangan dan satu untuk tes (nama tes wajib berakhiran `_test`):

   ```bash
   createdb -U postgres si_kskk
   createdb -U postgres si_kskk_test
   ```

3. Salin `.env.example` menjadi `.env.local`, lalu isi `DATABASE_URL`, `TEST_DATABASE_URL`, dan `DEV_SANDI_UJI`.

4. Buat tabel dan isi data uji:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Jalankan:

   ```bash
   npm run dev
   ```

   Buka http://localhost:3000. Di halaman masuk ada tombol **Masuk cepat sebagai …** untuk setiap peran (hanya di mode pengembangan). Bisa juga masuk biasa dengan username akun uji (mis. `sekretariat`, `operator.dkp`, `kepala.bappeda`) dan kata sandi `DEV_SANDI_UJI`.

Memasang di server dengan Supabase: [docs/PANDUAN-SUPABASE.md](docs/PANDUAN-SUPABASE.md).

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build dan jalankan versi produksi |
| `npm run db:migrate` | Terapkan berkas `database/migrations/*.sql` yang belum diterapkan |
| `npm run db:seed` | Isi OPD contoh dan akun uji (ditolak di produksi) |
| `npm run db:types` | Buat tipe tabel dari database ke `src/core/db/types.generated.ts` |
| `npm test` | Tes unit dan integrasi (integrasi butuh `TEST_DATABASE_URL`) |
| `npm run check` | Lint, TypeScript, tes, dan build sekaligus |

## Aturan singkat

- Kode fitur ditaruh di `src/modules/<modul>/`. Modul lain hanya mengimpor lewat `index.ts`-nya (dijaga ESLint).
- Setiap halaman, Server Action, dan Route Handler memanggil `requireUser()` atau `requireRole()` dari `@/core/auth/saat-ini`.
- Berkas migrasi yang sudah diterapkan tidak boleh diubah; buat berkas baru. `db:migrate` menolak berjalan bila isinya berubah.

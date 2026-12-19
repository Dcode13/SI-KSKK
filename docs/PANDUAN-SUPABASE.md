# Memasang SI KSKK dengan database Supabase

Untuk tim yang memasang aplikasi. Supabase dipakai sebagai **PostgreSQL saja**: login, hak akses, dan berkas tetap ditangani aplikasi.

## Yang perlu disiapkan

| Bahan | Keterangan |
|---|---|
| Kode | `git clone` dari GitHub, Node.js 24 |
| Proyek Supabase **kosong** | jangan menumpang proyek aplikasi lain |
| `Instrumen Monev KSKK_OPD.xlsx` | tidak ada di Git; minta ke Tim. Diimpor lewat aplikasi |
| Server dengan disk tetap | bukti OPD disimpan di disk, bukan di Supabase (lihat bagian Berkas bukti) |
| Domain dengan HTTPS | tanpa HTTPS, pengguna tidak bisa masuk |

## Langkah

1. **Sambungan.** Di dasbor Supabase, buka *Connect* dan salin alamat **Session pooler** (port 5432). *Direct connection* umumnya hanya IPv6. Pengguna database untuk migrasi dan untuk aplikasi **harus sama**. Di Vercel aplikasi otomatis memakai **Transaction pooler** (port 6543) dari alamat yang sama, karena mode Session hanya memberi 15 koneksi dan cepat habis oleh fungsi serverless; boleh juga langsung mengisi alamat port 6543 di variabel lingkungan Vercel.

2. **Wajib SSL.** Unduh sertifikat dari *Database Settings → SSL Configuration*, simpan di server, lalu tambahkan ke alamatnya:

   ```
   DATABASE_URL=postgresql://postgres.<ref>:<sandi>@<host-pooler>:5432/postgres?sslmode=verify-full&sslrootcert=/etc/si-kskk/supabase-ca.crt
   FILE_STORAGE_DIR=/var/lib/si-kskk/berkas
   ```

   Tanpa `sslmode`, pustaka database menyambung **tanpa enkripsi**. Nyalakan juga *Enforce SSL on incoming connections* di Supabase. Karakter khusus di kata sandi ditulis dalam bentuk URL (`@` menjadi `%40`).

   Simpan keduanya di `.env.local` pada folder kode (untuk langkah 3 dan 4), dan sebagai variabel lingkungan saat server dijalankan.

3. **Buat tabel dan admin pertama:**

   ```bash
   npm ci
   npm run db:migrate
   npm run admin:buat -- admin "Nama Lengkap"
   ```

   `db:migrate` harus menampilkan 19 berkas. Kata sandi sementara admin hanya tampil sekali. **Jangan** menjalankan `db:seed`: itu membuat akun uji.

4. **Tutup API Supabase.** Migrasi 0018 sudah menutup semua tabel dari kunci publik. Sebagai lapis kedua, matikan *Data API* di pengaturan proyek; aplikasi tidak memakainya. Periksa *Security Advisor*: yang boleh tersisa hanya catatan "RLS enabled, no policy", karena itu disengaja.

5. **Build dan jalankan** di sistem operasi yang sama dengan server: lihat [KESIAPAN-PRODUKSI.md](KESIAPAN-PRODUKSI.md).

6. **Isi data lewat aplikasi**, berurutan:

   | Peran | Menu | Pekerjaan |
   |---|---|---|
   | Admin | Kelola OPD | tempel daftar resmi OPD |
   | Admin | Pengguna | buat semua akun |
   | Sekretariat | Katalog Instrumen | impor Excel Instrumen, periksa, tetapkan berlaku |
   | Sekretariat | Master & periode | buat dan mulai tahun kerja, isi tanggal pelantikan |
   | Sekretariat | Katalog → Atur pelaksana | terapkan usulan, simpan per dimensi |

## Apa yang dibuat otomatis

- **Templat Excel OPD:** otomatis. Dibuat saat Operator menekan *Unduh templat*, dari katalog yang berlaku dan pelaksananya. Tidak ada berkas templat yang perlu dipasang.
- **Katalog Instrumen:** isinya **harus diimpor sekali** dari Excel. Setelah itu langkah, aturan batas waktu, dan usulan pelaksana dikenali otomatis.
- **Sembilan dimensi:** otomatis, dari migrasi.
- Usulan pelaksana mengenali Bappeda, Badan Keuangan, dan Inspektorat dari **nama** OPD, dan langkah dari **teksnya**. Bila Instrumen diubah kalimatnya, langkah itu perlu dipilih pelaksananya dengan tangan.

## Berkas bukti

Supabase hanya menyimpan data isian. Dokumen bukti (PDF, foto, Excel) tersimpan di `FILE_STORAGE_DIR` pada server aplikasi. Karena itu:

- gunakan VPS atau server dinas; **jangan hosting tanpa disk tetap** (mis. Vercel), karena berkas akan hilang;
- cadangkan folder itu bersama database. Cadangan Supabase tidak memuatnya.

## Yang sudah dan belum diuji

Diuji 19 Des 2026 dari unduhan GitHub yang bersih: pasang, 18 migrasi, build, admin pertama, 14 OPD contoh, impor 173 langkah, tahun kerja, pelaksana, dan templat Dinas Ketahanan Pangan (90 langkah). Databasenya PostgreSQL 18 lokal dengan pengguna bukan superuser dan peran `anon`/`authenticated` seperti Supabase.

**Belum diuji** pada proyek Supabase sungguhan (sambungan SSL dan pooler). Migrasi hanya memakai fitur yang ada sejak PostgreSQL 15.

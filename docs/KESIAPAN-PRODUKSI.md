# Kesiapan produksi

Diperiksa 19 Des 2026 dengan menjalankan paket `output: "standalone"` secara terpisah (mode produksi, database kosong, lalu database berisi data uji).

## Sudah terbukti

| Yang diuji | Hasil |
|---|---|
| `npm run build` | Berhasil, sekitar 24 detik; paket 30 MB |
| Migrasi dari database kosong | 17 migrasi berhasil |
| Admin pertama (`npm run admin:buat`), masuk, wajib ganti sandi | Berhasil di browser |
| 8 peran × 26 alamat | Tidak ada galat; akses tiap peran sesuai aturan |
| Templat Excel, unggah dan unduh bukti | Berhasil |
| Rahasia (`.env`) | Tidak ikut ke paket |
| Masuk cepat (keputusan 0013) | Mati di produksi; hanya muncul bila `MASUK_CEPAT=aktif`. Diuji 19 Des 2026: satu hasil build, saklar mati menolak juga permintaan palsu |
| Header keamanan, cookie sesi `__Host-` | Terpasang |

## Harus diselesaikan sebelum dipasang

1. **Daftar resmi OPD.** Menu **Kelola OPD** (Admin) sudah ada sejak 19 Des 2026; yang masih ditunggu adalah daftar resminya dari Tim.
2. **Paket harus dibuat di sistem operasi yang sama dengan server.** Komponen kata sandi (`@node-rs/argon2`) dan gambar (`sharp`) dipasang per sistem operasi. Paket dari Windows tidak bisa dipakai masuk di server Linux.
3. **Database di Supabase.** Ikuti [PANDUAN-SUPABASE.md](PANDUAN-SUPABASE.md). Belum diuji pada proyek Supabase sungguhan.
4. **Cadangan rutin** database dan folder berkas bukti belum diatur.

## Ketentuan server

- Node.js 24, PostgreSQL 18 (versi yang dipakai saat diuji).
- **Wajib HTTPS.** Cookie sesi hanya dikirim lewat HTTPS.
- `DATABASE_URL` dan `FILE_STORAGE_DIR`. Yang kedua wajib di luar folder aplikasi; aplikasi menolak melayani data bila kosong.
- **`MASUK_CEPAT` kosong** saat aplikasi dipakai sungguhan. Bila `aktif`, siapa pun bisa masuk tanpa kata sandi.
- Proksi (mis. Nginx): batas unggahan minimal 12 MB, teruskan `Host`, dan **timpa** `X-Forwarded-For` dengan alamat asli pengunjung. Pembatasan percobaan masuk memakai alamat ini.
- Salin `.next/static` ke `.next/standalone/.next/static` dan `public` ke `.next/standalone/public`.
- Migrasi dan `admin:buat` dijalankan dari kode sumber lengkap (butuh `tsx`), bukan dari paket standalone.

## Peringatan pustaka

`npm audit` melaporkan 8 peringatan, semuanya bawaan `exceljs` (dua tinggi: `exceljs` sendiri lewat `unzipper`). Celah `unzipper` menyangkut pembacaan bertahap (stream) dan penulisan ke disk. Aplikasi membaca Excel dari memori lewat `jszip`, jadi jalur itu tidak dipakai. Saran otomatis npm (turun ke exceljs 1.7.0) jangan dijalankan. Pantau rilis baru exceljs.

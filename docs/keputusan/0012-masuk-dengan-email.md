# 0012. Masuk dengan email

- Tanggal: 19 Des 2026
- Status: diterima (permintaan pengguna)
- Mengubah: baris "Cara masuk" di [ARSITEKTUR.md](../ARSITEKTUR.md) (sebelumnya NIP atau username saja, PRD F1.1)

## Keputusan

Selain NIP dan username, akun bisa masuk dengan **email**. Kolom isian di halaman masuk menjadi "Email, NIP, atau username":

- berisi `@` → dicari sebagai email;
- 18 angka → dicari sebagai NIP;
- selain itu → dicari sebagai username.

Username tidak boleh memuat `@`, jadi ketiganya tidak pernah tertukar.

## Aturan data (migrasi 0019)

- Email disimpan huruf kecil, maksimal 60 karakter, berformat email.
- Satu email hanya untuk satu akun (`pengguna_email_unik`).
- Email boleh kosong: akun tanpa email tetap masuk dengan NIP atau username.

## Akibat

- Pesan gagal masuk tetap satu untuk semua kasus: "Email/NIP/username atau kata sandi salah".
- Kata sandi baru tidak boleh sama dengan email, NIP, atau username.
- Email hanya pengenal masuk. Aplikasi belum mengirim surel apa pun; reset lewat email tetap rencana tahap 2 (setelah SMTP tersedia).
- Admin mengisi dan mengubah email di menu **Pengguna** (Tambah pengguna, dan Kelola → Ubah data). Email yang sudah dipakai akun lain ditolak; perubahan email tercatat di log audit.

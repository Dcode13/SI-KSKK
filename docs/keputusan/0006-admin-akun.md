# 0006 · Admin khusus akun

Tanggal: 19 Des 2026. Status: berlaku, kecuali butir Sekretariat (diganti [0011](0011-akun-hanya-admin.md)). Diputuskan pengguna setelah menu Pengguna selesai.

## Keputusan

- Ada peran **Admin** yang tugasnya hanya mengelola akun. Admin tidak mengisi, memeriksa, menilai, atau melihat berkas bukti, dan perannya tidak boleh dirangkap (dijaga database).
- **Admin** mengelola semua akun: dinas, Sekretariat, Sekretaris, Ketua, Pengarah, Koordinator, dan admin lain. Admin tidak bisa menangguhkan atau mereset akunnya sendiri, jadi selalu ada minimal satu admin aktif.
- ~~**Sekretariat** tetap mengelola akun dinas (Operator dan Kepala OPD) saja.~~ Diganti keputusan 0011: semua akun oleh Admin.

## Alasan

Sekretariat memeriksa berkas, Sekretaris menetapkan nilai. Bila Sekretariat bisa mereset akun Sekretaris, satu orang bisa melakukan keduanya.

## Risiko yang tersisa

Admin yang mereset kata sandi akun lain mengetahui kata sandi sementaranya. Setiap pembuatan, perubahan, penangguhan, dan reset tercatat di `log_audit` beserta pelakunya, dan pemilik akun akan menyadarinya karena kata sandi lamanya tidak berlaku.

## Admin pertama di server

Dibuat dari server, satu kali: `npm run admin:buat -- <username> "<nama lengkap>"`. Perintah ditolak bila sudah ada admin aktif; admin berikutnya dibuat dari menu Pengguna.

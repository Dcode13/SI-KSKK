# 0011. Semua akun dikelola Admin saja

- Tanggal: 19 Des 2026
- Status: diterima (permintaan pengguna)
- Mengganti: butir Sekretariat pada [0006](0006-admin-akun.md)

## Keputusan

Hanya **Admin** yang membuat, mengubah, menangguhkan, mengaktifkan, dan mereset akun, termasuk akun Operator dan Kepala OPD. Menu **Pengguna** dihapus dari Sekretariat, dan server menolak permintaannya.

## Alasan

Sekretariat memeriksa bukti yang dikirim OPD. Bila Sekretariat bisa mereset kata sandi Operator, satu orang bisa mengirim bukti atas nama dinas lalu memeriksanya sendiri. Satu pintu juga membuat jelas siapa yang dihubungi saat lupa kata sandi.

## Akibat

- Admin menangani semua permintaan reset, jadi sebaiknya ada **minimal dua akun Admin aktif**.
- Akun yang sudah dibuat Sekretariat tetap berlaku.
- Halaman masuk mengarahkan pengguna ke Admin.

# 0013. Masuk cepat untuk semua akun, bisa dinyalakan di produksi (mode demo)

- Tanggal: 19 Des 2026
- Status: diterima (permintaan pengguna, setelah diberi tahu risikonya)
- Mengubah: [ARSITEKTUR.md](../ARSITEKTUR.md) 3.5 dan 3.6 (sebelumnya masuk cepat hanya di pengembangan, 9 akun uji)

## Keputusan

Kotak **Masuk cepat** di halaman `/masuk` memuat **semua akun aktif** dari database, tanpa kata sandi, dalam kotak ringkas yang sama dengan kotak pengembangan sebelumnya:

- tombol pintas, satu per peran utama, dengan label dari `AKUN_UJI` (Operator DKP, Kepala DKP, Sekretariat, Sekretaris Tim, Koordinator D3, Kepala Bappeda (D1, D9 + OPD), Ketua Tim, Bupati, Admin). Tombol hanya muncul bila akunnya ada dan aktif;
- semua akun aktif lainnya lewat satu pilihan **Akun lain…**: kelompok Tim menurut Lampiran SK.104.V.2026 (Pengarah, Ketua, Sekretaris, Sekretariat, Koordinator menurut dimensi, Admin) lalu per OPD (Kepala OPD, lalu Operator). Akun yang sudah menjadi tombol tidak diulang.

Kapan tampil:

| Lingkungan | Masuk cepat |
|---|---|
| `npm run dev` | selalu, judul "Mode pengembangan" |
| Produksi | hanya bila `MASUK_CEPAT=aktif` (persis), judul "Mode demo" dan satu baris peringatan |

Saklar dibaca saat server berjalan, jadi satu hasil build bisa dinyalakan atau dimatikan cukup dengan mengubah env lalu memulai ulang server.

## Alasan

Pengguna membutuhkan demo dan presentasi di server produksi tanpa membagikan kata sandi tiap akun.

## Risiko dan penjagaan

- Selama aktif, **siapa pun yang membuka situs bisa masuk sebagai akun mana pun**, termasuk Bupati dan Admin. Admin bisa membuat akun dan mereset sandi, dan akun yang dibuat selama mode demo **tetap ada** setelah saklar dimatikan. Setelah demo, periksa menu Pengguna dan log audit.
- Saklar diperiksa di tiga tempat: tampilan, server action, dan service. Permintaan palsu ke action ditolak bila saklar mati (diuji pada build produksi).
- Setiap masuk cepat tercatat di log audit sebagai `autentikasi.masuk-cepat`.
- Akun yang ditangguhkan tidak tampil dan tidak bisa dipakai.
- `.env.example` dan [KESIAPAN-PRODUKSI.md](../KESIAPAN-PRODUKSI.md) mewajibkan `MASUK_CEPAT` kosong saat aplikasi dipakai sungguhan.

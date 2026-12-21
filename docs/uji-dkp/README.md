# Paket uji Form KSKK Dinas Ketahanan Pangan

Form KSKK DKP (148 baris, 8 dimensi) dimasukkan ke SI KSKK sebagai rencana aksi DKP tahun kerja 2027,
mengikuti keputusan 0001, 0003 dan 0004: Instrumen Monev KSKK tetap dasar nilai.

| Hasil pemetaan | Jumlah |
| --- | --- |
| Rincian tahapan di bawah langkah Instrumen (tidak dinilai sendiri) | 102 baris pada 49 langkah |
| Kegiatan khusus OPD (dipantau, tidak masuk nilai KSKK) | 46 baris |
| Tanggal Form yang disesuaikan ke batas Instrumen | 11 |

## Isi folder

| Berkas | Untuk |
| --- | --- |
| `Dokumen Uji 8 Dimensi - Form KSKK DKP.pdf` | Persiapan, akun, aturan nilai, 30 kasus uji (4 persiapan, 24 kasus otomatis, 2 manual) beserta hasil uji coba lokal, temuan, lembar pengesahan, dan pemetaan 148 baris. |
| `Alur Kerja Form KSKK DKP di SI KSKK.pdf` | Alur dari arahan pimpinan sampai nilai, status isian, pemetaan, kalender batas 2027. |
| `Uji Web SI KSKK - Skenario Bupati sampai DKP 8 Dimensi.pdf` | Hasil uji langsung di si-kskk.vercel.app, 20 Des 2026: urut dari login Bupati, arahan Ketua, templat Renja, 8 dimensi oleh DKP, pemeriksaan, penetapan, pantauan Koordinator, sampai keputusan Bupati. Berisi tangkapan layar, temuan, dan daftar periksa untuk uji ulang manual. |
| `Dinas Ketahanan Pangan - Templat Rencana Aksi KSKK 2027 (dari Form DKP).xlsx` | Templat aplikasi yang sudah terisi dari Form. Diunggah **sekali** oleh operator DKP di Rencana aksi › Isi rencana kerja lewat Excel. Lembar "Pemetaan Form DKP" menunjukkan ke mana setiap baris masuk. |
| `bukti-uji/` | 301 berkas bukti uji (PDF, Excel, Word, PNG), satu per butir bukti, per dimensi Form dan per langkah. Semuanya bertanda "DOKUMEN UJI", bukan dokumen resmi. |
| `bukti-uji/00 Uji jenis berkas/` | 4 berkas yang harus diterima, 4 yang harus ditolak (termasuk PDF 10,5 MB, sebaiknya tidak di-commit ke git), dan PDF 5 MB untuk menguji batas unggahan di Vercel. |

## Membuat ulang templat

Data Form ada di `database/seeds/dev/form-dkp.ts`, pemetaannya di `src/modules/rencana-opd/form-opd.ts`.
Bila katalog Instrumen atau batasnya berubah:

```bash
npm run form:dkp                # menulis templat ke folder kerja
npm run form:dkp -- <berkas.xlsx>
```

Skrip ini hanya membaca basis data (`DATABASE_URL`). Kegiatan khusus yang sudah ada dikenali dari kodenya,
jadi berkas yang dibuat ulang tidak menggandakan kegiatan. Berkas lama yang sudah pernah diunggah
jangan diunggah lagi: baris kegiatannya belum ber-ID dan akan menjadi 46 draf baru.

## Data uji di si-kskk.vercel.app

Uji web menulis ke basis data yang dipakai situs demo: arahan Ketua untuk DKP, 102 rincian dan 46 kegiatan
khusus DKP, isian realisasi beserta bukti, rekomendasi Koordinator D3, dan satu rekomendasi kebijakan yang
diputuskan Bupati. Semua bukti bertanda "DOKUMEN UJI". Data ini dibiarkan sebagai contoh dan tidak dihapus.

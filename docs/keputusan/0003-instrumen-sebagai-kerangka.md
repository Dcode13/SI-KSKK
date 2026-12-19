# 0003. Instrumen menjadi kerangka rencana aksi OPD

- Tanggal: 18 Des 2026
- Status: diterima (menggantikan cara impor Form OPD bebas di penerapan awal [0001](0001-instrumen-sebagai-patokan.md))

## Konteks

Penerapan pertama keputusan 0001 mengimpor Form KSKK OPD apa adanya, lalu menebak padanan setiap barisnya ke Instrumen dengan mencocokkan kata. Dicoba dengan Form DKP:
- hanya 14 dari 148 baris tercocokkan, sebagian keliru (1.1.3 → D1 no. 28, seharusnya no. 26)
- DKP mendapat 224 langkah dan 255 isian, banyak di antaranya kegiatan yang sama tercatat dua kali (grup DKP dan subbab Instrumen)
- rincian tahapan OPD (1.1.1–1.1.5) dinilai sendiri-sendiri, sehingga OPD yang merinci lebih banyak mendapat bobot lebih besar
- banyak istilah teknis (padanan, berpadanan, target internal) muncul ke pengguna

## Keputusan

1. **Kerangka rencana aksi setiap OPD = langkah Instrumen yang berlaku baginya.** Langkah ini muncul otomatis saat periode berjalan, dengan batas dan target Instrumen. Tidak ada impor atau pencocokan.
2. **Rincian tahapan** yang disusun OPD ditulis **di dalam** langkah Instrumen sebagai catatan kerja. **Tidak dinilai terpisah.** Tanggalnya tidak boleh melewati batas Instrumen.
3. **Kegiatan khusus OPD** (program teknis yang tidak ada di Instrumen, mis. data NBM/PPH/FSVA, cadangan pangan) diusulkan OPD per dimensi, lalu **disahkan atau dikembalikan Sekretariat**. Setelah disahkan, batas dan targetnya terkunci. Kegiatan khusus **hanya dipantau, tidak masuk nilai KSKK** ([keputusan 0004](0004-kegiatan-khusus-pemantauan.md)).
4. Excel tetap bisa dipakai lewat **templat yang dikeluarkan aplikasi**, bukan Form bebas: satu lembar per dimensi, baris INSTRUMEN dengan ID sistem, rincian ditulis di bawahnya, kegiatan khusus di bawah penanda "KEGIATAN KHUSUS OPD". Unggahan bersifat semua-atau-tidak: satu kesalahan membatalkan semuanya, dan kesalahannya ditampilkan per lembar dan baris (`src/modules/rencana-opd/templat.ts`).

## Akibat

- Tabel `rencana_aksi` dan `rencana_aksi_langkah` (0009) dibongkar oleh migrasi 0010, diganti `kegiatan_khusus` dan `rincian_tahapan`. Isian realisasi merujuk langkah Instrumen (`langkah_id`) atau kegiatan khusus (`kegiatan_id`).
- Daftar langkah satu OPD disusun satu fungsi, `susunLangkahOpd`, dan dipakai menu Rencana aksi OPD, isian realisasi, dan Pemeriksaan berkas.
- Masih terbuka: langkah Instrumen berpelaksana "kabupaten" (41 langkah) belum punya pengisi. Usul: Sekretariat menetapkannya sebagai "OPD tertentu" (penanggung jawab menurut Pedoman) lewat menu Atur pelaksana.

## Perubahan 19 Des 2026

- Sumber bukti rincian tahapan menjadi butir unggahan tambahan pada langkah Instrumen induknya (pilihan pengguna). Butir yang menyebut dokumen yang sama dengan butir sebelumnya tidak diulang (semua kata salah satunya termuat di yang lain).
- Kegiatan khusus OPD hanya dipantau, tidak dinilai: [keputusan 0004](0004-kegiatan-khusus-pemantauan.md).

# 0001. Instrumen Monev sebagai patokan penilaian, langkah khusus OPD ikut dihitung

- Tanggal: 18 Des 2026
- Status: diterima
- Menjawab: K-7 ([ANALISIS-SUMBER.md](../ANALISIS-SUMBER.md)) dan K-10 ([ANALISIS-DKP-VS-INSTRUMEN.md](../ANALISIS-DKP-VS-INSTRUMEN.md))

## Konteks

Ada dua daftar langkah KSKK:
- **Instrumen Monev KSKK**: katalog standar kabupaten. Batas waktu kecepatan dan target ketepatannya diturunkan dari Pedoman/Perbup.
- **Form KSKK OPD**: rencana aksi yang disusun OPD sendiri.

Perbandingan dengan Form DKP menunjukkan tiga hal:
- banyak batas DKP lebih longgar dari Instrumen (hingga +106 hari)
- sebagian langkah wajib Instrumen tidak ditulis
- ada langkah program teknis OPD yang tidak ada di Instrumen

## Keputusan

1. **Instrumen Monev adalah patokan.** Untuk setiap langkah OPD yang punya padanan di Instrumen, kecepatan dihitung dari **batas waktu Instrumen** dan ketepatan dinilai terhadap **target ketepatan Instrumen**. OPD boleh menetapkan target internal yang lebih awal, tetapi tidak memengaruhi nilai.
2. **Langkah Instrumen yang berlaku bagi OPD wajib ada** di daftar langkah OPD, walaupun tidak ditulis di Form OPD.
3. **Langkah khusus OPD** (tanpa padanan di Instrumen, mis. harga pangan, CPPD, Gerakan Pangan Murah) **ikut dihitung** dalam nilai KSKK, dengan batas waktu dan target ketepatan dari Form OPD.
4. **Dimensi setiap langkah mengikuti Instrumen.** Langkah khusus OPD memakai dimensi sheet tempatnya di Form.

## Akibat

- Katalog Instrumen disimpan sebagai data master per tahun kerja (dikelola Sekretariat). Setiap langkah katalog punya pelaksana (semua OPD / OPD tertentu / kabupaten) dan aturan batas (tanggal TA, relatif peristiwa, berkala, berkelanjutan, bersyarat).
- Impor Form OPD mencocokkan setiap langkah ke katalog. Sistem mengusulkan padanannya, Sekretariat menyetujui. Batas OPD yang lebih lambat dari Instrumen ditandai.
- Karena batas langkah khusus OPD ditentukan OPD sendiri dan ikut dinilai, **rencana aksi OPD harus disahkan Sekretariat sebelum dinilai**. Setelah disahkan, batas dan target terkunci. Perubahannya diajukan OPD dan disetujui Sekretariat, dengan riwayat tercatat. Tanpa aturan ini, OPD bisa memundurkan batasnya sendiri.
- Langkah Instrumen yang tidak relevan bagi OPD (mis. PAD jika tidak memungut) ditandai *tidak berlaku* dengan alasan, disetujui Sekretariat, dan tidak masuk nilai.

## Penerapan

Penerapan pertama (impor Form OPD bebas dan pencocokan padanan) menghasilkan langkah ganda dan dibatalkan. Cara yang berlaku: [keputusan 0003](0003-instrumen-sebagai-kerangka.md), Instrumen sebagai kerangka, rincian tahapan tidak dinilai, kegiatan khusus OPD disahkan Sekretariat.

> Butir 3 (langkah khusus OPD ikut dihitung) diubah oleh [keputusan 0004](0004-kegiatan-khusus-pemantauan.md): kegiatan khusus OPD hanya dipantau, tidak masuk nilai KSKK.

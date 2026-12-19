# Analisis dokumen sumber KSKK

Dibaca 18 Des 2026 dari folder `D:\KASKK DOKUMEN`. Urutan kekuatan acuan: **SK dan Pedoman** (dasar hukum dan prosedur) > **Excel** (alat kerja) > **prototipe** (tafsiran). Jika prototipe berbeda dengan sumber, sumber yang dipakai.

| Dokumen | Isi | Peran dalam sistem |
|---|---|---|
| `SK TIM PENGENDALI KSKK.pdf` (hasil pindai, 7 hlm) | Kepbup SK.104.V.2026, 5 Mei 2026: susunan tim, tugas, alur pelaporan | Peran, hak, dan alur pesan (M1, M7–M10) |
| `Pedoman Teknis KSKK.pdf` (131 hlm) | Uraian 9 dimensi, tabel tahapan, waktu, output, penanggung jawab; Bab 10.1 pelaporan, penghargaan, dan sanksi | Dasar katalog langkah dan aturan evaluasi |
| `Instrumen Monev KSKK_OPD.xlsx` | Sampul, Rekap Nilai, 9 sheet dimensi, **173 langkah standar** | **Katalog langkah kabupaten** dan rumus nilai |
| `Form KSKK Dinas Ketahanan Pangan.xlsx` | 8 sheet, 148 langkah dengan tanggal konkret | **Contoh rencana aksi OPD** (format impor) |
| `KSKK BIDANG PERKIM KIRIM PAK BUPATI.pdf` | "Lampiran 1.a Form Analisis Tugas/Fungsi dan Program/Kegiatan OPD Tahun 2023" | Format lama berbasis subkegiatan. Hanya sebagai riwayat |

---

## 1. SK Tim Pengendali (SK.104.V.2026)

Judul lengkap: *Penetapan Tim Pengendali Kebijakan Strategis Kecepatan dan Ketepatan (KSKK) Perencanaan, Pelaksanaan dan Evaluasi APBD*. SK ini mencabut SK 44.II.2026. Dasar hukumnya antara lain Permendagri 86/2017, PP 12/2019, dan Permendagri 77/2020.

### Susunan tim (Lampiran)

| Unsur | Pejabat |
|---|---|
| I. Pengarah/Penasehat | 1. Bupati · 2. Wakil Bupati |
| II. Ketua | Sekretaris Daerah |
| III. Sekretaris | 1. Asisten Ekonomi dan Pembangunan · 2. **Kabag Administrasi Pembangunan** (dua orang) |
| IV. Koordinator Dimensi | 1 Perencanaan dan Data: Kepala Bappeda · 2 Penganggaran: Kaban Keuangan · 3 PBJ: Kabag PBJ · 4 Pelayanan Publik: Asisten Pemerintahan dan Kesra · 5 Manajemen ASN: Kepala BKPP · 6 BMD: Kaban Keuangan · 7 PAD: Asisten Administrasi dan Umum · 8 APIP pada Pencegahan: Inspektur Daerah · 9 Pelaporan: Kepala Bappeda |
| Sekretariat | Bagian Administrasi Pembangunan |

### Tugas (Diktum KETIGA)

- **A. Pengarah:** memberi arahan strategis, pembinaan, pengawasan, dan rekomendasi kebijakan dalam rangka percepatan dan ketepatan program/kegiatan, penyelesaian masalah strategis, dan sinkronisasi pembangunan.
- **B. Ketua:**
  1. mengendalikan dan mengoordinasikan kebijakan strategis APBD
  2. mengawal keselarasan dokumen RPJMD, RKPD, KUA, PPAS, RKA PD, DPA, dan dokumen pendukung (Permendagri 86/2017)
  3. mengendalikan kualitas perencanaan dan penganggaran: tujuan, sasaran, indikator kinerja, target, lokasi, kelompok sasaran, pagu, dan sumber pendanaan program, kegiatan, dan subkegiatan
  4. mengoordinasikan percepatan tahapan perencanaan dan penganggaran sampai penetapan dan pelaksanaan APBD
- **C. Sekretaris:**
  1. monev berkala program, kegiatan, dan subkegiatan APBD (ketercapaian kinerja, efektivitas, efisiensi, kesesuaian rencana dengan pelaksanaan)
  2. **mengendalikan pemanfaatan Sistem Monev dan/atau aplikasi pendukung** guna menjamin keselarasan, keakuratan, validitas, dan keterpaduan data (inilah dasar hukum SI KSKK)
  3. menyusun dan menyampaikan laporan hasil pengendalian, pemantauan, dan evaluasi kepada Bupati, secara berkala dan/atau sewaktu-waktu
- **D. Koordinator dimensi:**
  1. identifikasi, analisis, dan penanganan masalah strategis, serta rekomendasi dan langkah tindak lanjut
  2. mengoordinasikan OPD untuk masalah lintas sektor dan strategis
  3. memberi rekomendasi kebijakan strategis kepada Bupati
  4. (mengulang angka 2)

**KEEMPAT:** tim dibantu Sekretariat. **KELIMA:** tim beserta sekretariat melapor kepada Bupati **melalui Sekretaris Daerah**. **KEENAM:** biaya dibebankan pada DPA masing-masing OPD.

### Akibat untuk sistem

- Pemetaan setiap tugas SK ke menu aplikasi, beserta statusnya: [PEMETAAN-SK-APLIKASI.md](PEMETAAN-SK-APLIKASI.md).
- Peran `sekretaris` bisa dipegang **dua akun** (Asisten II dan Kabag Adm. Pembangunan). Kabag Adm. Pembangunan juga memimpin Sekretariat, jadi satu orang bisa memegang `sekretaris` dan `sekretariat`. Rancangan peran ganda kita sudah mendukung ini.
- SK **tidak mengatur peran di dalam OPD**. OPD adalah pihak yang dipantau. Peran di dalam OPD diatur Pedoman (lihat 2.2).
- Ketua tugas 1 menyebut "Tahun Anggaran 2026". Tim ini bekerja per tahun anggaran, jadi **periode adalah dimensi utama** semua data.

## 2. Pedoman Teknis KSKK

### 2.1 Isi
- Bab I: KSKK adalah Peraturan Bupati. **Kecepatan** = selesai sesuai atau lebih cepat dari target waktu. **Ketepatan** = kesesuaian pelaksanaan dan hasil dengan dokumen perencanaan. Monev menjadi *early warning system*.
- Bab II–X: setiap dimensi berisi subbab, dan setiap subbab punya **tabel tahapan** dengan kolom: No · Tahapan · Uraian Kegiatan · Waktu Pelaksanaan · Output/Hasil · Penanggung Jawab · Keterangan. Contoh RPJMD: "Paling lambat 45 hari setelah KDH dilantik", dengan penanggung jawab Bappeda/Tim Penyusun.
- Penanggung jawab tiap tahapan bisa **Bupati, Bappeda, Inspektorat, TAPD, DPRD, OPD, Kepala Desa**, dan lainnya. Tidak semua tahapan dikerjakan semua OPD.

### 2.2 Bab 10.1: Pelaporan dan Evaluasi KSKK (penghargaan dan sanksi)

| Tahapan | Siapa | Kapan | Output |
|---|---|---|---|
| 1. Pelaporan monev KSKK oleh PD | **Kepala PD** | Periodik sesuai jadwal Tim | **Laporan KSKK PD** (hard copy & soft copy, manual dan/atau lewat website) memuat **Realisasi Anggaran, Realisasi Fisik, Capaian Syarat Kecepatan, Capaian Syarat Ketepatan** |
| 2. Evaluasi periodik | Tim Pengendali | Periodik | Hasil evaluasi periodik seluruh PD (realisasi vs target) |
| 3. Penetapan penghargaan PD terbaik | Bupati / Tim | Setelah evaluasi | Kepbup tentang Penghargaan KSKK |
| 4. Sanksi atas kelalaian/keterlambatan | Bupati / Tim | Setelah evaluasi | Keputusan/sanksi |

Kinerja diukur dari **aspek output** (realisasi anggaran dan fisik) dan **aspek prosedural** (ketepatan waktu dan kepatuhan persyaratan administrasi). Rujukannya Pasal 38–39 Perbup KSKK. Jenis penghargaan dan sanksi ditetapkan dengan Kepbup.

### 2.3 Akibat untuk sistem
- Yang menyampaikan laporan adalah **Kepala PD**. Operator menyiapkan isian, Kepala PD yang mengajukan. Ini menjawab keputusan K-1 (lihat bagian 6).
- Realisasi anggaran dan fisik **dilaporkan OPD** sebagai bagian Laporan KSKK PD. Di prototipe, angka ini diisi Sekretariat.
- **Penghargaan dan sanksi** adalah ujung alur evaluasi, tetapi **tidak ada di prototipe**. Perlu modul: peringkat periodik, lalu usulan penghargaan/sanksi, lalu keputusan Bupati.

## 3. Instrumen Monev KSKK (katalog kabupaten)

### 3.1 Struktur
- **Sampul:** Instansi/OPD, Periode Monitoring, Tahun Anggaran, Tim Monev, Tanggal Pengisian. Instrumen **diisi per OPD per periode oleh petugas monev** ("kolom kuning diisi petugas monev").
- **Sheet dimensi** (9 sheet). Kolom: No · Langkah KSKK · Variabel/Sub-Indikator · Sumber Bukti · **Batas Waktu (Kecepatan)** · **Target Ketepatan (Substansi)** · Realisasi Waktu · Realisasi Dokumen/Bukti · Keterangan/Tindak Lanjut. Langkah dikelompokkan dalam subbab (A, B, C…) yang sejajar dengan subbab Pedoman.
- **Rekap Nilai:** per dimensi berisi **rata-rata skor kecepatan**, **rata-rata skor ketepatan**, nilai KSKK dimensi, dan kategori. Barisnya ditutup dengan **Nilai KSKK keseluruhan OPD**.

Jumlah langkah per dimensi: D1 38 · D2 23 (nomor 19 ganda) · D3 22 · D4 13 · D5 8 · D6 6 · D7 12 · D8 6 + 18 + 4 · D9 23.

### 3.2 Aturan nilai (resmi, dari Sampul)
- Kecepatan: **100** selesai sebelum atau tepat batas waktu · **50** terlambat sampai 7 hari · **0** terlambat lebih dari 7 hari.
- Ketepatan: **100** dokumen/bukti lengkap **dan sesuai substansi** · **50** sebagian · **0** tidak ada.
- Kategori: ≥ 85 Sangat Baik · 70–84 Baik · 55–69 Cukup · 40–54 Kurang · < 40 Sangat Kurang · kosong = "Belum Diisi".
- Prototipe sudah sesuai pada semua aturan ini.

### 3.3 Konflik di dalam Instrumen sendiri
- Petunjuk no. 5: "Nilai KSKK Keseluruhan = **rata-rata dari seluruh skor indikator** pada semua dimensi".
- Rumus Rekap E16: `AVERAGE(E7:E15)` = **rata-rata nilai dimensi**.
- Rumus per dimensi di Rekap rusak (`#REF!`), jadi cara menghitung nilai dimensi tidak bisa dipastikan dari Excel.

Inilah asal keputusan K-3. Perlu ditetapkan Sekretaris Tim.

### 3.4 Jenis batas waktu (paling penting untuk logika)

Batas waktu di Instrumen **berupa aturan, bukan tanggal**. Ada lima jenis:

| Jenis | Contoh | Cara menghitung |
|---|---|---|
| **Tanggal terhadap tahun anggaran** | "Paling lambat 31 Januari N-1", "15 Mei tahun berjalan", "20 Januari setelah TA berakhir" | Tanggal + tahun relatif (N-1, N, N+1) terhadap TA periode |
| **Relatif terhadap peristiwa** | "45 hari setelah KDH dilantik", "10 hari kerja setelah LHP diterima", "Setelah penetapan pemenang", "1 bulan setelah Perda RPJMD ditetapkan" | Butuh **tanggal peristiwa** (diisi). Satuan hari kalender, hari kerja, minggu, atau bulan. Bisa bergantung pada langkah lain |
| **Berkala** | "Setiap triwulan, paling lambat tgl 10 setelah triwulan berakhir", "bulanan, paling lambat tgl 5", "semesteran", "setiap caturwulan" | Satu langkah menjadi **beberapa kejadian** per periode, masing-masing dengan batasnya sendiri |
| **Berkelanjutan / sesuai kebutuhan** | "Berkelanjutan", "Berkala sesuai kebutuhan", "Sesuai metode dan jadwal" | Tidak ada tanggal. Kecepatan **tidak bisa dihitung**, hanya ketepatan |
| **Bersyarat** | "Jika ada pengaduan/risiko tinggi", "jika ada pembaruan regulasi" | Langkah hanya berlaku jika syaratnya terjadi. Jika tidak, ditandai **tidak berlaku** dan tidak dinilai |

Ada juga batas **ganda** dalam satu langkah, misalnya "Batas input 20 April, dikunci 30 April N-1", atau "Reviu maks. 1 Maret; Penetapan maks. 5 Maret".

### 3.5 Penanggung jawab dan cakupan
Banyak langkah di Instrumen bukan milik semua OPD:
- milik **Bappeda**: RPJMD, RKPD, Pokir
- milik **Badan Keuangan** atau **TAPD**: SSH, KUA-PPAS, LKPD
- milik **Inspektorat**: reviu
- milik **Desa atau Camat**: Musdes, APBDes

Langkah-langkah ini adalah **tonggak tingkat kabupaten** atau milik OPD tertentu. Prototipe hanya memakai tonggak RKPD dan KUA-PPAS (Dim.1 no.14–20, Dim.2 no.11–12) sebagai "Siklus APBD" Ketua.

### 3.6 Cacat data di Instrumen
- Dim.2: nomor **19 ganda**, dan satu baris tanpa batas waktu.
- Dim.7: satu langkah **tanpa nomor** (seharusnya 7).
- Dim.8: dua subbab berlabel "B", dan penomoran dimulai ulang (1–6, 1–18, 8–11).
- Sampul menyebut "10 sheet … 8 sheet per Dimensi", padahal ada 9 dimensi.
- Petunjuk no. 8 menyebut "referensi pasal Perbup", tetapi **tidak ada kolom pasal**.
- Nomor Perbup KSKK masih "Nomor … Tahun 2026".

## 4. Form KSKK OPD (contoh: Dinas Ketahanan Pangan)

- 8 sheet dengan **kolom yang sama dengan Instrumen**, ditambah kolom **Kode** (1.1.1). Batas waktu sudah berupa **tanggal konkret**.
- Langkahnya disusun **oleh OPD sendiri** sesuai urusannya (contoh: "Menyusun data dasar ketahanan pangan", "Cadangan pangan"). Langkah ini **tidak dipetakan satu-satu** ke nomor Instrumen.
- Kolom Realisasi Waktu diberi validasi Excel: tanggal ≥ 1 Jan 2026.
- Tidak ada sheet PAD (dimensi 7). Sheet 7 adalah SPIP (dimensi 8), sheet 8 adalah Pelaporan (dimensi 9).
- Cacat yang sama dengan yang tercatat di [ANALISIS-PROTOTIPE.md](ANALISIS-PROTOTIPE.md):
  - dua grup "2.1" (kode ganda)
  - satu tanggal ditulis sebagai teks `29/02/2027` (tanggal tidak valid)
  - satu batas waktu di tahun 2026, sementara sebagian besar di 2027

## 5. Hubungan sumber dengan prototipe

| Hal | Sumber | Prototipe | Tindakan |
|---|---|---|---|
| Susunan tim, tugas, alur ke Bupati lewat Sekda | SK | Sesuai | Pakai |
| Rumus kecepatan/ketepatan, kategori | Instrumen | Sesuai | Pakai |
| Nilai keseluruhan OPD | Instrumen tidak konsisten | Tidak konsisten | **Putuskan (K-3)** |
| Rata-rata kecepatan dan ketepatan **dipisah** per dimensi | Instrumen Rekap | Hanya nilai gabungan | Tambahkan |
| Yang dinilai | Instrumen (katalog kabupaten, diisi petugas monev) **dan** Form OPD (rencana aksi, diisi OPD) | Hanya Form OPD | **Putuskan (K-7)** |
| Batas waktu relatif, berkala, berkelanjutan, bersyarat | Instrumen | Tidak ada (semua tanggal tetap) | Tambahkan ke model langkah |
| Status "tidak berlaku" untuk langkah bersyarat | Instrumen | Tidak ada | Tambahkan |
| Penanggung jawab per langkah (OPD tertentu atau kabupaten) | Pedoman, Instrumen | Tidak ada | Tambahkan |
| Laporan KSKK PD (realisasi anggaran, fisik, kecepatan, ketepatan) oleh **Kepala PD** | Pedoman 10.1 | Anggaran dan fisik diisi Sekretariat | Isian anggaran/fisik **oleh OPD**, diperiksa Sekretariat |
| Penghargaan dan sanksi (Kepbup) | Pedoman 10.1, Instrumen D9 no.3 | Tidak ada | Modul baru (setelah dashboard) |
| Tonggak siklus APBD | Instrumen D1/D2 | 11 tonggak tetap | Diambil dari katalog, tidak dikunci di kode |
| Verifikasi Sekretariat lalu penetapan Sekretaris | SK (C.1–2, KEEMPAT) | Ada | Pakai |
| Masalah, rapat, rekomendasi koordinator | SK D | Ada | Pakai |
| Kotak masuk, disposisi, keputusan Bupati, arahan | SK A, B, KELIMA | Ada | Pakai |
| Keselarasan dokumen dan 8 aspek kualitas | SK B.2–3 | Ada | Pakai |

## 6. Keputusan: yang terjawab sumber dan yang masih terbuka

| Kode | Pertanyaan | Status |
|---|---|---|
| K-1 | Persetujuan Kepala OPD sebelum diajukan | **Diputuskan:** operator mewakili Kepala OPD, mengajukan langsung tanpa persetujuan. Lihat [keputusan 0002](keputusan/0002-operator-mewakili-opd.md) |
| K-2 | Kecepatan dari tanggal realisasi atau tanggal pengajuan | Terbuka. Instrumen memakai "Realisasi Waktu Pelaksanaan" (tanggal kegiatan terlaksana, dibuktikan dokumen). Usul: **tanggal realisasi yang dibuktikan dokumen**, dengan tanggal pengajuan tetap dicatat |
| K-3 | Nilai OPD = rata-rata langkah atau rata-rata dimensi | **Terbuka, konflik ada di Instrumen sendiri.** Perlu ditetapkan Sekretaris Tim |
| K-4 | Boleh ajukan hanya dengan tautan | Terbuka. Instrumen: ketepatan 100 hanya jika "dokumen/bukti lengkap dan sesuai substansi" |
| K-5 | Tanggal posisi laporan | Terbuka. Usul: evaluasi periodik menyimpan **tanggal posisi** (akhir triwulan) dan dibekukan |
| K-6 | Siapa menutup arahan | Terbuka |
| **K-7 (baru)** | **Apa yang dinilai:** (a) hanya rencana aksi OPD (Form KSKK, seperti prototipe); (b) hanya katalog Instrumen per OPD; atau (c) keduanya, yaitu rencana aksi OPD **disusun dari** katalog Instrumen sehingga tiap langkah OPD merujuk langkah katalog | **Diputuskan: (c), Instrumen sebagai patokan.** Lihat [keputusan 0001](keputusan/0001-instrumen-sebagai-patokan.md) |
| **K-8 (baru)** | Langkah tanpa tanggal (berkelanjutan/sesuai kebutuhan): kecepatan dinilai bagaimana? Usul: hanya ketepatan yang dihitung, nilai langkah = ketepatan | Terbuka |
| **K-9 (baru)** | Langkah tingkat kabupaten (milik Bappeda, BKAD, TAPD, Inspektorat): masuk nilai OPD pelaksananya, atau hanya menjadi tonggak di Ruang kendali? | Terbuka |

## 7. Akibat untuk model data

Tambahan dan perubahan terhadap entitas di [ANALISIS-PROTOTIPE.md](ANALISIS-PROTOTIPE.md):

- **`katalog_langkah`** (dari Instrumen, per versi Perbup):
  - dimensi, subbab, nomor, langkah, variabel, sumber bukti (slot), target ketepatan
  - **aturan batas** (jenis + parameter) dan teks batas asli
  - penanggung jawab (semua OPD / OPD tertentu / kabupaten)
  - rujukan pasal
- **`aturan_batas`**: jenis (`tanggal_ta`, `relatif_peristiwa`, `berkala`, `berkelanjutan`, `bersyarat`), tanggal + tahun relatif (N-1/N/N+1), peristiwa acuan + jumlah + satuan (hari/hari kerja/minggu/bulan), pola berkala.
- **`peristiwa`** per periode: tanggal pelantikan KDH, tanggal LHP diterima, penetapan Perda RPJMD, dan sebagainya. Diisi Sekretariat, lalu batas relatif dihitung otomatis.
- **`langkah`** di rencana aksi OPD: tanggal batas konkret, ditambah **rujukan opsional ke `katalog_langkah`** (tergantung K-7).
- **`realisasi`**: tambah status **`tidak_berlaku`** (langkah bersyarat yang tidak terjadi), dengan alasan, disetujui Sekretariat.
- **`kejadian_langkah`**: untuk langkah berkala, satu baris per kejadian (mis. triwulan I–IV), masing-masing dinilai.
- **`laporan_kskk_pd`** per OPD per periode: realisasi anggaran %, realisasi fisik %, ditambah ringkasan kecepatan/ketepatan dari sistem. Diajukan Kepala OPD.
- **`evaluasi_periodik`**: tanggal posisi, peringkat OPD (dibekukan), usulan penghargaan/sanksi, dan Kepbup.
- **`hari_libur`**: untuk menghitung "hari kerja".

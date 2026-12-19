# Pemetaan tugas SK Tim Pengendali ke aplikasi

Dibuat 18 Des 2026. Sumber: Keputusan Bupati Gorontalo Utara **SK.104.V.2026** (5 Mei 2026), Diktum KETIGA–KELIMA dan Lampiran. Ringkasan isi SK ada di [ANALISIS-SUMBER.md](ANALISIS-SUMBER.md) bagian 1. Teks lengkap hasil ketik ulang: `SK_TIM_PENGENDALI_KSKK_TEKS.docx` (salinan dari pindaian di `D:\KASKK DOKUMEN`).

Menu aplikasi diambil dari `src/components/layout/menu.ts`.

Status: ✅ sudah bisa dipakai · 🟡 dasarnya ada, layarnya belum · ⬜ belum dibangun

## Kesimpulan

Setiap tugas di SK sudah punya tempat di menu aplikasi. Yang sudah berjalan baru **fondasinya**: periode, katalog Instrumen, pelaksana langkah, tanggal peristiwa kabupaten, dan isian realisasi OPD. **Tugas inti Tim KSKK sendiri** (memeriksa ketepatan, menetapkan nilai, menangani masalah, melapor ke Bupati) belum ada yang bisa dipakai.

## 1. Pengarah: Bupati dan Wakil Bupati (peran `pengarah`)

| Tugas SK | Menu | Status |
|---|---|---|
| A. Arahan strategis, pembinaan, pengawasan, rekomendasi kebijakan | Rekap nilai OPD, Arahan Pengarah | 🟡 **Rekap nilai OPD ✅** (/rekap-nilai), **Keputusan atas rekomendasi ✅** (/rekomendasi). Arahan Pengarah belum |
| Menerima laporan tim **melalui Sekda** (KELIMA) | Belum ada kotak masuk laporan | ⬜ |

## 2. Ketua: Sekretaris Daerah (peran `ketua`)

| Tugas SK | Menu | Status |
|---|---|---|
| B.1 Mengendalikan dan mengoordinasikan kebijakan strategis APBD | Ruang kendali | ⬜ |
| B.2 Keselarasan dokumen RPJMD, RKPD, KUA, PPAS, RKA PD, DPA (Permendagri 86/2017) | Keselarasan & kualitas | ⬜ |
| B.3 Kualitas perencanaan: tujuan, sasaran, indikator, target, lokasi, kelompok sasaran, pagu, sumber dana per program/kegiatan/subkegiatan | Keselarasan & kualitas | ⬜ Datanya belum ada |
| B.4 Percepatan tahapan sampai penetapan dan pelaksanaan APBD | Siklus APBD | 🟡 Batas waktu katalog dan tanggal peristiwa kabupaten (KUA-PPAS dll.) sudah ada |
| Gerbang laporan tim ke Bupati (KELIMA) | Kotak masuk | 🟡 Rekomendasi Koordinator ✅ (/rekomendasi), arahan Sekda ✅ (/arahan, [keputusan 0009](keputusan/0009-arahan-ketua.md)). Laporan Sekretaris belum |

## 3. Sekretaris: Asisten Ekonomi dan Pembangunan, Kabag Administrasi Pembangunan (peran `sekretaris`)

| Tugas SK | Menu | Status |
|---|---|---|
| C.1 Monev berkala program/kegiatan/subkegiatan: capaian kinerja, efektivitas, efisiensi, kesesuaian rencana dan pelaksanaan | Monev berkala, Penetapan nilai | 🟡 **Penetapan nilai per langkah ✅** (19 Des 2026: ketepatan akhir, nilai langkah, status final). **Rekap nilai semua OPD ✅** (/rekap-nilai). Monev berkala belum |
| C.2 Mengendalikan pemanfaatan sistem monev: keselarasan, keakuratan, validitas, keterpaduan data. **Dasar hukum SI KSKK** | Pengendalian data, Katalog Instrumen (baca) | 🟡 Katalog dan periode sudah ada, tetapi dikelola Sekretariat |
| C.3 Laporan hasil pengendalian dan monev ke Bupati, berkala dan sewaktu-waktu | Laporan ke Bupati | ⬜ |

## 4. Koordinator Dimensi (peran `koordinator`, cakupan per dimensi)

| Tugas SK | Menu | Status |
|---|---|---|
| D.1 Identifikasi, analisis, penanganan masalah strategis; rekomendasi dan tindak lanjut | Pantauan dimensi, Register masalah | ✅ 19 Des 2026 (/pantauan, /masalah): langkah bermasalah, rekomendasi per langkah, register masalah. OPD terkait membacanya di /catatan (tanda belum dibaca per akun). Lampiran masalah belum |
| D.2 dan D.4 Mengoordinasikan OPD untuk masalah lintas sektor dan strategis (isi D.4 mengulang D.2) | Koordinasi OPD | ⬜ |
| D.3 Rekomendasi kebijakan strategis kepada Bupati | Rekomendasi ke Bupati | ✅ 19 Des 2026 (/rekomendasi, [keputusan 0008](keputusan/0008-rekomendasi-lewat-sekda.md)) |
| Susunan koordinator (Lampiran IV) | Master & periode | ✅ Jabatan koordinator tercatat per dimensi |

Kepala Bappeda memegang dimensi 1 dan 9; Kaban Keuangan dimensi 2 dan 6. Keduanya juga Kepala OPD. Peran ganda dan cakupan beberapa dimensi sudah didukung.

## 5. Sekretariat: Bagian Administrasi Pembangunan (peran `sekretariat`)

SK hanya menyebut tim "dibantu oleh Sekretariat" (KEEMPAT). Semua menu Sekretariat adalah turunan tugas tim.

| Pekerjaan | Status |
|---|---|
| Master & periode, impor dan penetapan katalog Instrumen, atur pelaksana, tanggal peristiwa kabupaten | ✅ |
| Pemeriksaan berkas: antrean, buka bukti, usulan ketepatan, teruskan ke Sekretaris atau kembalikan ke OPD (menu **Pemeriksaan berkas**, 18 Des 2026) | ✅ |
| Pengesahan kegiatan khusus OPD di atas kerangka Instrumen (menu **Kegiatan khusus OPD**, keputusan 0003) | ✅ |
| Pengguna: tambah akun, tangguhkan, aktifkan, reset kata sandi. Seluruhnya oleh peran **Admin**, bukan Sekretariat ([keputusan 0011](keputusan/0011-akun-hanya-admin.md)) | ✅ |
| Input monev, pengendalian data, dukungan rapat, draf laporan | ⬜ |

## 6. OPD: Kepala OPD dan Operator (peran `kepala_opd`, `operator`)

SK tidak mengatur OPD; OPD adalah pihak yang dipantau. Dasarnya Pedoman Bab 10.1 (Kepala PD menyampaikan Laporan KSKK PD). Operator mewakili OPD, lihat [keputusan 0002](keputusan/0002-operator-mewakili-opd.md).

| Pekerjaan | Status |
|---|---|
| Rencana aksi: isi tanggal realisasi, unggah bukti, ajukan, tarik kembali | ✅ |
| Realisasi anggaran dan fisik (isi Laporan KSKK PD) | ⬜ |
| Nilai OPD | ✅ (19 Des 2026, /nilai) |

## 7. Hal yang perlu diputuskan

| Kode | Pertanyaan | Usulan |
|---|---|---|
| SK-1 | Cakupan SK (B.3, C.1) menyebut kinerja, pagu, dan efisiensi **per subkegiatan**, sedangkan Instrumen hanya menilai langkah prosedural. Apakah data subkegiatan ikut masuk aplikasi? | Mulai dari realisasi anggaran dan fisik per OPD sesuai Laporan KSKK PD; data subkegiatan diputuskan kemudian |
| SK-2 | Laporan ke Bupati harus **melalui Sekda** (KELIMA). | Rekomendasi Koordinator (D.3) dan laporan Sekretaris (C.3) masuk ke kotak Ketua dulu, lalu Ketua meneruskan ke Pengarah. Alur ini wajib di aplikasi |
| SK-3 | "Penetapan nilai" oleh Sekretaris berasal dari prototipe, tidak tertulis eksplisit di SK. | Dipakai, sebagai bagian C.1 (monev) dan C.2 (keakuratan data) |
| SK-4 | Siapa yang menetapkan katalog Instrumen berlaku? C.2 menempatkan pengendalian sistem pada Sekretaris. | Sekretariat menyiapkan draf, Sekretaris yang menetapkan berlaku |

## 8. Usulan urutan pembangunan

Mengikuti aliran data, dari isian OPD sampai ke Bupati:

1. ~~**Pemeriksaan berkas** oleh Sekretariat: mengisi usulan ketepatan.~~ Selesai 18 Des 2026.
2. ~~**Penetapan nilai** oleh Sekretaris (C.1).~~ Selesai 19 Des 2026.
3. ~~**Pantauan dimensi dan register masalah** oleh Koordinator (D.1).~~ Selesai 19 Des 2026.
4. **Ruang kendali dan siklus APBD** untuk Ketua (B.1, B.4).
5. **Laporan dan rekomendasi ke Bupati melalui Sekda** (C.3, D.3, KELIMA).

## 9. Catatan teks SK

Kekeliruan ketik di SK asli (disalin apa adanya di hasil ketik ulang):

- Mengingat no. 3: "Lembaran Negaran".
- Mengingat no. 6: Tambahan Lembaran Negara PP 12/2019 tertulis 6233. Nomor yang benar kemungkinan 6322.
- Memperhatikan no. 1: "Pejabaran" (Penjabaran).
- Lampiran: "Bapppeda"; nomor IV dipakai dua kali (Koordinator dan Sekretariat).

## 10. Menu yang belum dibuat

Dihapus dari tampilan 19 Des 2026 atas permintaan pengguna: menu hanya tampil bila sudah bisa dipakai. Rencananya tetap berlaku.

| Peran | Menu |
|---|---|
| Koordinator | Koordinasi OPD (M7), Rekap dimensi (M7) |
| Sekretariat | Input monev (M8), Pengendalian data (M8), Keselarasan & kualitas (M9), Siklus APBD (M9), Dukungan rapat (M8), Draf laporan (M8) |
| Sekretaris | Monev berkala (M8), Pengendalian data (M8), Laporan ke Bupati (M8) |
| Ketua | Ruang kendali (M9), Keselarasan & kualitas (M9), Siklus APBD (M9) |
| Pengarah | Arahan Pengarah (M10) |

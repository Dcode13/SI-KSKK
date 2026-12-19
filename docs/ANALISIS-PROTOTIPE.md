# Logika bisnis KSKK dari prototipe

Sumber: prototipe klik "SI KSKK prototipe" (claude.ai/artifact/N2CdYpykSwJYoSYmaLZgrN), dibaca dari kode sumbernya, 18 Des 2026.

Dokumen ini hanya mengambil **aturan dan alur** dari prototipe. Data contoh prototipe tidak dipakai: rencana aksi DKP, nilai acak OPD lain, pesan contoh, dan tanggal tonggak. Semua data di aplikasi nyata berasal dari master yang diisi Sekretariat dan dari impor Form KSKK.

Dokumen sumber resmi (SK, Pedoman, Instrumen, Form OPD) dianalisis di [ANALISIS-SUMBER.md](ANALISIS-SUMBER.md). Jika aturan di sini berbeda dengan sumber, sumber yang berlaku.

Setiap aturan punya kode (mis. `PN-03`). Kode ini dirujuk di `service.ts` dan nama tes, supaya terlacak dari aturan ke kode. Aturan yang masih harus diputuskan ditandai **[PUTUSKAN]** dan dikumpulkan di bagian 12.

---

## 1. Aktor dan hak

| Peran | Wewenang inti |
|---|---|
| `operator` | Mengisi realisasi dan bukti langkah milik OPD-nya |
| `kepala_opd` | **[PUTUSKAN K-1]** Prototipe tidak punya peran ini |
| `sekretariat` | Memeriksa berkas, mengusulkan nilai ketepatan, mengisi monev, keselarasan, kualitas, dan siklus, mendukung rapat, menyusun draf laporan, mengelola master dan pengguna |
| `sekretaris` | Menetapkan nilai, memberi catatan monev, mengirim laporan ke Bupati melalui Ketua |
| `koordinator` | Untuk dimensinya: memantau, mencatat masalah, mengoordinasikan OPD, memberi rekomendasi |
| `ketua` | Mendisposisi kotak masuk, memberi arahan, mengawal keselarasan, kualitas, dan siklus (hanya baca) |
| `pengarah` | Memberi arahan ke Ketua, memutuskan hal yang diteruskan Ketua |

- **HK-01** Semua pesan ke Bupati lewat Ketua Tim (Sekda), sesuai Diktum KELIMA. Tidak ada jalur langsung dari koordinator atau Sekretaris ke Pengarah.
- **HK-02** Koordinator hanya melihat dan bertindak pada dimensi yang menjadi cakupannya. Akun dengan beberapa dimensi berpindah dimensi tanpa ganti peran.
- **HK-03** Operator dan Kepala OPD hanya melihat data OPD-nya sendiri.
- **HK-04** Menu yang dipakai bersama punya hak berbeda per peran:
  - Monev: angka diisi Sekretariat, catatan oleh Sekretariat dan Sekretaris.
  - Keselarasan, kualitas, dan siklus: diubah oleh Sekretariat, Ketua hanya membaca.
  - Dashboard: semua peran pimpinan bisa membaca, hanya Pengarah yang memutuskan.

## 2. Struktur rencana aksi

Hierarki: **Periode → OPD → Rencana aksi → Kegiatan (per dimensi) → Langkah → Slot bukti**.

Isi setiap langkah: kode, nama tahap, variabel atau sub indikator, daftar bukti, batas waktu, dan target ketepatan.

- **RA-01** Daftar bukti dipecah pada tanda `;` menjadi **slot bukti**. Satu slot berarti satu berkas yang diharapkan. Jika kosong, ada satu slot "Bukti dokumen".
- **RA-02** Lembar Excel dipetakan ke dimensi melalui **tabel pemetaan**, bukan dari urutan lembar. Contoh dari form DKP: lembar ke-7 adalah dimensi 8. Sebuah OPD boleh tidak punya semua dimensi.
- **RA-03** Kode langkah **tidak dijamin unik** dalam satu form, karena ada grup bernomor ganda. Kunci langkah memakai id internal. Importer memberi peringatan bila ada kode ganda.
- **RA-04** Tanggal batas yang tidak valid atau formatnya berbeda **ditolak dengan pesan per baris**. Tidak ada koreksi diam-diam.
- **RA-05** Batas waktu dalam satu rencana aksi boleh melintasi tahun. Periode tidak ditebak dari tanggal.
- **RA-06** Impor menampilkan pratinjau (jumlah langkah per dimensi, peringatan) sebelum disimpan.

## 3. Mesin status langkah

```text
            Ajukan (OPD)              Teruskan (Sekretariat)          Tetapkan (Sekretaris)
 draf ─────────────────▶ diajukan ─────────────────────▶ diperiksa ─────────────────────▶ terverifikasi
  ▲                        │  ▲                             │
  │  perbaiki              │  └── Kembalikan (Sekretaris) ──┘
  └──── dikembalikan ◀─────┘  Kembalikan (Sekretariat)
```

- **ST-01** Status tersimpan: `draf` (atau belum ada isian), `diajukan`, `diperiksa`, `dikembalikan`, `terverifikasi`.
- **ST-02** "Lewat batas" **bukan status tersimpan**. Ini kondisi turunan: belum diajukan **dan** hari ini sudah melewati batas.
- **ST-03** OPD hanya bisa mengubah isian saat status `draf` atau `dikembalikan`. Simpan draf tidak mengubah status.
- **ST-04** Syarat Ajukan: tanggal realisasi terisi **dan** minimal satu bukti. **[PUTUSKAN K-4]** Apakah tautan saja tanpa berkas sudah cukup?
- **ST-05** Sekretariat → Kembalikan ke OPD: **catatan wajib**, status menjadi `dikembalikan`.
- **ST-06** Sekretariat → Teruskan: menyimpan **usulan ketepatan** (100/50/0) dan catatan pemeriksaan, status menjadi `diperiksa`.
- **ST-06a** (tambahan aplikasi) Usulan ketepatan di bawah 100 **wajib disertai catatan**, supaya Sekretaris tahu alasannya. Catatan pengembalian minimal 10 karakter.
- **ST-06b** (tambahan aplikasi) Catatan penerusan dan usulan ketepatan **hanya terlihat Tim**. OPD melihat bahwa isiannya sudah diperiksa, tetapi angka usulan baru terlihat setelah Sekretaris menetapkan nilai.
- **ST-07** Sekretaris → Kembalikan ke Sekretariat: **catatan wajib**, status kembali `diajukan` dengan tanda "dikembalikan Sekretaris" di antrean Sekretariat.
- **ST-08** Sekretaris → Tetapkan: menyimpan **ketepatan akhir** (boleh berbeda dari usulan), status menjadi `terverifikasi`. Status ini final.
- **ST-09** Setiap perpindahan status dicatat (waktu, pelaku, peran, catatan) dan ditampilkan sebagai riwayat langkah.
- **ST-10** Saat langkah dibuka, OPD dan pemeriksa melihat catatan pengembalian terakhir dan rekomendasi koordinator.

## 4. Rumus nilai

- **PN-01 Kecepatan.** `selisih = tanggal_realisasi − batas` (dalam hari). Jika ≤ 0 → **100**; 1–7 → **50**; > 7 → **0**. **[PUTUSKAN K-2]** tanggal mana yang dipakai.
- **PN-02 Usulan ketepatan dari sistem** berdasarkan kelengkapan slot: semua slot terisi → 100, sebagian → 50, kosong → 0. Ini hanya usulan awal untuk Sekretariat.
- **PN-03 Ketepatan akhir** = nilai yang ditetapkan Sekretaris (100/50/0).
- **PN-04 Nilai langkah** = `(kecepatan + ketepatan) / 2`, **hanya** untuk langkah `terverifikasi`.
- **PN-05 Langkah tidak dilaporkan:** belum diajukan dan hari ini > batas + **7 hari** → nilai langkah **0** (kecepatan 0, ketepatan 0).
- **PN-06** Langkah lain (diajukan, diperiksa, dikembalikan, terlambat ≤ 7 hari tanpa laporan) **belum dihitung**.
- **PN-07 Nilai dimensi OPD** = rata-rata nilai langkah yang dihitung di dimensi itu.
- **PN-08 Nilai OPD** = rata-rata **nilai dimensi** (diputuskan 19 Des 2026, [keputusan 0005](keputusan/0005-nilai-opd-rata-rata-dimensi.md)).
- **PN-09 Nilai kabupaten** = rata-rata **capaian** semua OPD (diubah 19 Des 2026, [keputusan 0007](keputusan/0007-capaian-nilai.md)).
- **PN-10 Kategori:** ≥ 85 Sangat Baik · ≥ 70 Baik · ≥ 55 Cukup · ≥ 40 Kurang · < 40 Sangat Kurang. Tanpa nilai: "Belum ada nilai".
- **PN-11** Satu fungsi hitung dipakai semua menu (Nilai OPD, Rekap dimensi, Dashboard, Ruang kendali, laporan), supaya angkanya selalu sama.

## 5. Koordinator dimensi

- **KO-01 Langkah bermasalah** di dimensinya: lewat batas, dikembalikan, **atau** nilai langkah < 75.
- **KO-02** Rekomendasi per langkah bisa dicatat kapan saja dan terlihat oleh OPD dan pemeriksa. Rekomendasi disimpan sebagai riwayat bertanggal, bukan ditimpa.
- **KO-03 Analisis dimensi:**
  - kegiatan dengan jumlah langkah bermasalah terbanyak
  - OPD dengan nilai dimensi < **55**
- **KO-04 Register masalah** berisi: judul, OPD terkait (bisa banyak), penyebab, tindak lanjut, penanggung jawab, tenggat, lampiran, tanda **lintas sektor**, dan status `terbuka → dalam_penanganan → selesai`.
- **KO-05** "Catat masalah" dari langkah bermasalah membuat isian awal: judul dari kode dan nama langkah, OPD dari langkah itu, penyebab dari statusnya.
- **KO-06** Rapat koordinasi hanya bisa dijadwalkan untuk masalah **lintas sektor yang belum selesai**. Saat dijadwalkan, status masalah `terbuka` otomatis menjadi `dalam_penanganan`.
- **KO-07** Rapat berisi: tanggal, tempat, OPD diundang, waktu undangan dikirim (ditandai Sekretariat), notulen, dan lampiran (berita acara, daftar hadir). Hasil rapat bisa diisi koordinator maupun Sekretariat.
- **KO-08 Rekomendasi ke Bupati** berisi: isu, usulan kebijakan, urgensi (biasa / segera / sangat segera), dan lampiran. Pesan **otomatis melampirkan dasar data**: nilai rata-rata dimensi beserta kategorinya, dan jumlah masalah terbuka. Pesan masuk ke kotak masuk Ketua (HK-01).
- **KO-09** Setiap masalah bisa dijadikan rekomendasi, dengan isian awal dari judul dan tindak lanjutnya.

## 6. Kotak masuk Ketua, disposisi, dan keputusan Pengarah

- **KM-01 Jenis pesan:** `arahan_pengarah`, `rekomendasi_koordinator`, `laporan_sekretaris`.
- **KM-02 Status pesan:** `baru` (perlu keputusan) → `didisposisi`.
- **KM-03 Pilihan disposisi** untuk rekomendasi dan laporan:
  - Tindak lanjuti oleh koordinator dimensi
  - Bahas dalam rapat Tim Pengendali / TAPD
  - **Teruskan kepada Bupati**
  - Arsipkan
- **KM-04 Pilihan disposisi** untuk arahan Pengarah:
  - **Turunkan sebagai arahan Ketua**
  - Bahas dalam rapat
  - Arsipkan
- **KM-05** Disposisi boleh disertai catatan Ketua dan lampiran.
- **KM-06** Pesan yang diteruskan kepada Bupati muncul di Dashboard Pengarah. Keputusan Pengarah: **Setujui / Setujui dengan catatan / Tolak / Minta kajian lanjutan**, disertai catatan, lampiran, dan siapa yang memutuskan (Bupati atau Wakil). Keputusan kembali ke kotak masuk Ketua.
- **KM-07** Dari pesan yang sudah diputuskan Bupati, atau dari arahan Pengarah, Ketua bisa **menurunkannya sebagai arahan**. Arahan yang dihasilkan menyimpan rujukan ke pesan sumbernya.
- **KM-08** Pengirim selalu bisa melihat status pesannya: di meja Ketua → disposisi → keputusan Bupati, termasuk catatan dan lampiran Sekda dan Bupati.
- **KM-09 Arahan Pengarah** berisi: jenis (arahan strategis / pembinaan / pengawasan / rekomendasi kebijakan), sasaran, isi, tenggat opsional, dan lampiran. Pengarah melihat kepada siapa arahannya diturunkan dan status masing-masing.

## 7. Arahan Ketua

- **AR-01** Penerima arahan adalah **peran beserta cakupannya**: koordinator dimensi n, Sekretaris Tim, Sekretariat, atau OPD tertentu (Kepala OPD). Penerima tidak disimpan sebagai teks.
- **AR-02** Isi dan **tenggat wajib**. Lampiran opsional.
- **AR-03** Arahan tampil sebagai banner di menu kerja utama penerima:

  | Penerima | Menu |
  |---|---|
  | Koordinator | Pantauan dimensi |
  | Sekretaris | Penetapan nilai |
  | Sekretariat | Pemeriksaan berkas |
  | OPD | Rencana aksi |

- **AR-04** Status arahan: `terbuka` / `selesai`. Arahan terbuka yang melewati tenggat ditandai **lewat tenggat**.
- **AR-05** Penerima melapor, **Ketua yang menutup** (diputuskan 19 Des 2026, [keputusan 0009](keputusan/0009-arahan-ketua.md)).

## 8. Laporan ke Bupati

- **LP-01** Sekretariat menyusun **draf**: jenis (berkala / sewaktu-waktu), periode, judul, analisis dan usulan rekomendasi, lampiran.
- **LP-02** Draf menyimpan **ringkasan otomatis yang dibekukan** saat disusun:
  - nilai kabupaten dan kategorinya
  - dimensi terlemah
  - OPD kategori Kurang dan Sangat Kurang
  - realisasi fisik dan anggaran periode terhadap target
  - jumlah tonggak siklus yang lewat batas
- **LP-03** Status draf: `draf` (di meja Sekretaris) → `dikembalikan` (catatan wajib) atau `terkirim`.
- **LP-04** Saat mengirim, Sekretaris boleh menyunting judul dan rekomendasi serta menambah lampiran. Hasilnya menjadi pesan `laporan_sekretaris` di kotak masuk Ketua.
- **LP-05** Sekretaris juga boleh menyusun laporan sewaktu-waktu sendiri, tanpa draf Sekretariat.

## 9. Monev berkala pelaksanaan APBD

- **MV-01** Per OPD per triwulan: realisasi **anggaran %** dan **fisik %** (0–100), ditambah catatan temuan.
- **MV-02** Target fisik kumulatif per triwulan **25 / 50 / 75 / 100 %**. Sebaiknya diatur di master periode.
- **MV-03 Deviasi fisik** = fisik − target. < −10 merah (tertinggal), < 0 kuning, ≥ 0 hijau.
- **MV-04 Efisiensi** = fisik − anggaran. < −5 "anggaran mendahului fisik", > 5 "fisik mendahului anggaran", selain itu "seimbang".
- **MV-05** Ringkasan per periode: rata-rata fisik, rata-rata anggaran, jumlah OPD tertinggal > 10 poin dari OPD yang sudah dilaporkan, dan batas laporan periode.

## 10. Pengendalian kualitas data (pemeriksaan otomatis)

- **KD-01 Kelengkapan:** langkah lewat batas yang belum dilaporkan.
- **KD-02 Validitas:** langkah diajukan dengan slot bukti yang belum lengkap.
- **KD-03 Keakuratan:** tanggal realisasi lebih besar dari hari ini.
- **KD-04 Keakuratan:** realisasi lebih dari **90 hari** sebelum batas (tidak wajar, perlu dikonfirmasi ke OPD).
- **KD-05 Keterpaduan:** OPD aktif yang rencana aksinya belum diimpor untuk periode berjalan.

## 11. Pengawalan Ketua: keselarasan, kualitas, siklus

- **KK-01 Keselarasan dokumen.** Rantai dokumen beserta acuannya diatur di master: RPJMD → RKPD → KUA → PPAS → RKA PD → DPA. Per dokumen dicatat:
  - ketersediaan: belum dicek / tersedia / belum tersedia
  - keselarasan: belum dicek / selaras / perlu penyesuaian
  - catatan
- **KK-02 Kualitas per OPD** dinilai pada 8 aspek: tujuan, sasaran, indikator kinerja, target, lokasi, kelompok sasaran, pagu anggaran, sumber pendanaan. Status per aspek: belum dinilai / sesuai / perlu perbaikan / tidak sesuai, dengan catatan.
- **KK-03 Tonggak siklus APBD** adalah **data master per tahun anggaran** (nama, batas, dasar aturan). Sekretariat mengisi tanggal selesai. Status tonggak:
  - selesai tepat waktu
  - selesai terlambat n hari
  - lewat batas n hari
  - mendekati batas (≤ **21 hari**)
  - belum jatuh tempo
- **KK-04 Ruang kendali Ketua** dihitung dari:
  - jumlah pesan baru
  - arahan terbuka dan yang lewat tenggat
  - jumlah tonggak lewat batas
  - jumlah dokumen yang perlu penyesuaian
  - per dimensi: nilai rata-rata, jumlah OPD di bawah 55, masalah terbuka, dan arahan terbuka

## 12. Keputusan yang dibutuhkan

| Kode | Pertanyaan | Perilaku prototipe |
|---|---|---|
| K-1 | Apakah isian operator perlu disetujui **Kepala OPD** sebelum diajukan? | Tidak ada peran Kepala OPD |
| K-2 | Skor kecepatan diukur dari **tanggal realisasi yang diisi OPD** atau **tanggal pengajuan** ke sistem? Bagaimana dengan pengajuan ulang setelah dikembalikan? | Tanggal isian OPD |
| K-3 | Nilai OPD = rata-rata **semua langkah** atau rata-rata **nilai dimensi**? | Tidak konsisten |
| K-4 | Boleh mengajukan hanya dengan tautan, tanpa berkas? | Boleh |
| K-5 | Apakah laporan dan dashboard perlu **tanggal posisi** (mis. posisi 31 Mar), atau selalu hari ini? | Tanggal acuan simulasi |
| K-6 | Siapa yang menutup arahan: penerima melapor selesai lalu Ketua menutup, atau penerima langsung? | Keduanya bisa |

Jawaban dicatat sebagai berkas di `docs/keputusan/`.

## 13. Yang tidak dibawa dari prototipe

- Semua data contoh: rencana aksi DKP, nilai acak OPD, pesan kotak masuk contoh, tanggal tonggak siklus, dan nilai monev triwulan I.
- Login dengan memilih peran. Di aplikasi nyata, peran berasal dari akun.
- Tanggal acuan simulasi (lihat K-5).
- Tombol demo "Kosongkan semua isian" dan "Muat data contoh".
- Penyimpanan di peramban (localStorage/IndexedDB). Di aplikasi nyata data disimpan di PostgreSQL dan berkas di server.

Yang **dipertahankan** sebagai pola tampilan: kotak "Tentang menu ini" (apa, diisi oleh, ke mana datanya), kartu alur per dimensi di halaman OPD, chip saring status, dan banner arahan di menu kerja penerima.

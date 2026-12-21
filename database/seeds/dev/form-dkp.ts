// Form KSKK Dinas Ketahanan Pangan, tahun kerja 2027 (8 dimensi, 148 baris), disalin dari
// "Form KSKK Dinas Ketahanan Pangan" (PDF 17 halaman). Teks kolom ditulis apa adanya.
//
// `ke` menentukan ke mana baris masuk di SI KSKK (keputusan 0003 dan 0004; perbandingan di
// docs/ANALISIS-DKP-VS-INSTRUMEN.md):
//   rincian → rincian tahapan di bawah langkah Instrumen (dimensi mengikuti Instrumen, IN-07)
//   khusus  → kegiatan khusus OPD (dimensi: sheet Form; dimensi 7 Form = D8 aplikasi, dimensi 8 Form = D9)
// Pakai: npm run form:dkp (scripts/templat-form-dkp.ts) → templat Excel terisi → unggah sebagai operator DKP.
import type { BarisFormOpd, FormOpd, TujuanBaris } from "../../../src/modules/rencana-opd/form-opd";

const ri = (dimensi: number, no: string, langkah: string): TujuanBaris => ({ jenis: "rincian", dimensi, no, langkah });
const kh = (dimensi: number): TujuanBaris => ({ jenis: "khusus", dimensi });
const b = (kode: string, tahapan: string, variabel: string, sumberBukti: string, batas: string, target: string, ke: TujuanBaris, catatan?: string): BarisFormOpd =>
  ({ kode, tahapan, variabel, sumberBukti, batas, target, ke, ...(catatan ? { catatan } : {}) });

// Langkah Instrumen tujuan rincian: dimensi aplikasi, no. asli, penggalan nama.
const I = {
  timRenja: ri(1, "25", "Tim Penyusun Renja"),
  rancanganRenja: ri(1, "26", "Rancangan Awal Renja"),
  penetapanRenja: ri(1, "27", "Penetapan Renja PD"),
  rencanaData: ri(1, "35", "Perencanaan Pengumpulan Data"),
  kumpulData: ri(1, "36", "Pengumpulan Data"),
  validasiData: ri(1, "37", "Verifikasi, Validasi"),
  tetapkanData: ri(1, "38", "Penetapan & Pelaporan Data"),
  rka: ri(2, "13", "Penyusunan RKA OPD"),
  evaluasiRealisasi: ri(2, "16", "Evaluasi Realisasi"),
  rkaPerubahan: ri(2, "19", "OPD menyusun RKA"),
  reviuRkaPerubahan: ri(2, "19", "Reviu RKA Perubahan"),
  kebutuhanKak: ri(3, "3", "Identifikasi Kebutuhan"),
  dokPemilihan: ri(3, "5", "Dokumen Pendukung Pemilihan"),
  pemilihan: ri(3, "6", "Pemilihan Penyedia"),
  kontrak: ri(3, "7", "Penandatanganan Kontrak"),
  precon: ri(3, "8", "Rapat Persiapan"),
  kendaliWaktu: ri(3, "10", "Pengendalian Waktu"),
  dokumentasi: ri(3, "13", "Dokumentasi"),
  pho: ri(3, "17", "Serah Terima Pekerjaan (PHO)"),
  standarPelayanan: ri(4, "1", "Standar Pelayanan Publik"),
  skm: ri(4, "4", "Pelaksanaan SKM"),
  perjanjianKinerja: ri(4, "10", "Perjanjian Kinerja"),
  pengaduan: ri(4, "13", "Kanal Pengaduan"),
  anjab: ri(5, "1", "Analisis Jabatan"),
  skp: ri(5, "4", "PKP & SKP"),
  kompetensi: ri(5, "5", "Pengembangan Kompetensi"),
  disiplin: ri(5, "7", "Reward & Sanksi"),
  rkbmd: ri(6, "1", "Perencanaan Pengadaan BMD"),
  catatBmd: ri(6, "2", "Pencatatan BMD"),
  inventarisasi: ri(6, "4", "Inventarisasi Fisik"),
  hapusBmd: ri(6, "6", "Penghapusan BMD"),
  satgasSpip: ri(8, "1", "Satuan Tugas (Satgas) SPIP"),
  rencanaKerjaSpip: ri(8, "2", "Rencana Kerja SPIP"),
  integritas: ri(8, "3", "pakta integritas"),
  konteksRisiko: ri(8, "6", "konteks penilaian risiko"),
  identifikasiRisiko: ri(8, "7", "mengidentifikasi dan menganalisis risiko"),
  rtp: ri(8, "8", "Rencana Tindak Pengendalian"),
  profilRisiko: ri(8, "9", "profil risiko"),
  fisikAset: ri(8, "11", "pengendalian fisik atas aset"),
  capaianTriwulan: ri(8, "14", "reviu capaian program"),
  tindakLanjut: ri(8, "17", "Menindaklanjuti hasil pemantauan"),
  laporanSpip: ri(8, "18", "Melaporkan penyelenggaraan SPIP"),
  rencanaTlLhp: ri(8, "8", "Rencana Aksi Tindak Lanjut LHP"),
  laporTlLhp: ri(8, "11", "Pelaporan Hasil TL"),
  tutupKas: ri(9, "8", "Penutupan Buku Kas"),
  rekonLk: ri(9, "9", "Rekonsiliasi Laporan Keuangan"),
  lkOpd: ri(9, "10", "Penyusunan Laporan Keuangan OPD"),
  lakip: ri(9, "14", "Lakip PD"),
  ikk: ri(9, "18", "Data IKK"),
} as const;

const TA_LALU = "Untuk TA 2027. Padanan Instrumen-nya (batas \"N-1\") jatuh di tahun kerja 2026; langkah Instrumen yang sama di tahun kerja 2027 (untuk TA 2028) tetap wajib dan belum ada di Form.";

export const FORM_DKP: FormOpd = {
  opdKode: "dkp",
  judul: "Form KSKK Dinas Ketahanan Pangan",
  tahun: 2027,
  dimensi: [
    {
      no: 1, nama: "Perencanaan",
      kelompok: [
        { kode: "1.1", judul: "Menyusun Renja Perangkat Daerah 2028", baris: [
          b("1.1.1", "Membentuk tim penyusun Renja", "Ketersediaan tim dan jadwal kerja", "SK tim; jadwal penyusunan", "30/04/2027", "SK dan jadwal ditetapkan", I.timRenja),
          b("1.1.2", "Mengevaluasi Renja tahun lalu dan menghimpun data", "Analisis capaian dan permasalahan", "Evaluasi Renja; data kinerja", "31/05/2027", "100% program dievaluasi", I.rancanganRenja, "Tahap persiapan rancangan awal Renja."),
          b("1.1.3", "Menyusun rancangan Renja", "Keselarasan dengan Renstra dan rancangan RKPD", "Rancangan Renja; matriks keselarasan", "15/06/2027", "100% subkegiatan selaras", I.rancanganRenja),
          b("1.1.4", "Melaksanakan Forum Perangkat Daerah", "Partisipasi pemangku kepentingan", "Undangan; daftar hadir; berita acara", "30/06/2027", "Seluruh usulan diberi keputusan", I.penetapanRenja, "Forum PD Renja berada di antara rancangan awal dan penetapan (Instrumen hanya memuat Forum PD Renstra, D1 no.9)."),
          b("1.1.5", "Verifikasi dan penetapan Renja", "Pengesahan Renja 2027", "Hasil verifikasi Bappeda; Renja ditetapkan", "31/07/2027", "Koreksi verifikasi 100% ditindaklanjuti", I.penetapanRenja, "Variabel di Form tertulis \"Renja 2027\", padahal kelompoknya Renja 2028."),
        ] },
        { kode: "1.2", judul: "Menyusun Data Dasar Ketahanan Pangan", catatan: "Data sektoral DKP (NBM, PPH, FSVA) mengisi langkah Data Sektoral D1 no.35–38 yang wajib bagi OPD.", baris: [
          b("1.2.1", "Menetapkan tim dan format data", "Penanggung jawab setiap data", "Surat tugas; format data", "15/01/2027", "Semua sumber data memiliki PIC", I.rencanaData),
          b("1.2.2", "Mengumpulkan data produksi, stok, konsumsi dan kerawanan", "Kelengkapan data", "Data BPS/OPD; surat permintaan data", "15/02/2027", "100% indikator terisi", I.kumpulData),
          b("1.2.3", "Memvalidasi dan menganalisis data", "Keakuratan NBM, PPH dan FSVA", "Berita acara validasi; kertas kerja", "15/03/2027", "Tidak ada data belum terverifikasi", I.validasiData),
          b("1.2.4", "Menetapkan dan mendiseminasikan hasil", "Pemanfaatan hasil untuk perencanaan", "Dokumen FSVA, NBM, PPH; bahan paparan", "31/03/2027", "3 dokumen ditetapkan dan disebarluaskan", I.tetapkanData),
        ] },
        { kode: "1.3", judul: "Menyusun Perjanjian Kinerja", catatan: "Instrumen meletakkan Perjanjian Kinerja di D4 no.10.", baris: [
          b("1.3.1", "Menyusun pohon kinerja dan cascading", "Logika sasaran sampai individu", "Pohon kinerja; matriks cascading", "10/01/2027", "100% sasaran terurai", I.perjanjianKinerja),
          b("1.3.2", "Merumuskan indikator dan target", "Indikator SMART dan selaras DPA", "Daftar IKU; definisi operasional", "20/01/2027", "100% indikator memiliki formula dan baseline", I.perjanjianKinerja),
          b("1.3.3", "Menandatangani dan mempublikasikan PK", "Legalitas PK berjenjang", "PK bertanda tangan; publikasi", "31/01/2027", "100% pejabat/pegawai memiliki PK", I.perjanjianKinerja),
        ] },
        { kode: "1.4", judul: "Menyusun Rencana Aksi", catatan: "Tidak ada padanan di Instrumen.", baris: [
          b("1.4.1", "Menguraikan target per triwulan", "Target terukur per periode", "Matriks target triwulan", "20/01/2027", "100% indikator memiliki target", kh(1)),
          b("1.4.2", "Menetapkan jadwal, anggaran dan PIC", "Keterpaduan kegiatan, kas dan pengadaan", "Jadwal; matriks PIC", "25/01/2027", "100% subkegiatan memiliki PIC dan jadwal", kh(1)),
          b("1.4.3", "Menetapkan rencana aksi", "Pengesahan rencana aksi", "Rencana aksi ditandatangani", "31/01/2027", "Dokumen sah dan disosialisasikan", kh(1)),
        ] },
      ],
    },
    {
      no: 2, nama: "Penganggaran",
      kelompok: [
        { kode: "2.1", judul: "Menyusun RKA-OPD 2028", baris: [
          b("2.1.1", "Menelaah KUA-PPAS dan pedoman RKA", "Pemahaman pagu dan ketentuan", "KUA-PPAS; SE penyusunan RKA; notulen", "31/08/2027", "Seluruh bidang menerima pagu", I.rka),
          b("2.1.2", "Menyusun KAK, RAB dan usulan belanja", "Kewajaran sesuai SSH/SBU/ASB", "KAK; RAB; dukungan harga", "15/09/2027", "100% subkegiatan memiliki KAK dan RAB", I.rka),
          b("2.1.3", "Menginput dan menyampaikan RKA", "Ketepatan kode rekening dan sumber dana", "RKA; bukti input SIPD", "22/09/2027", "Tidak ada salah rekening", I.rka),
          b("2.1.4", "Memperbaiki hasil reviu APIP/TAPD", "Tindak lanjut koreksi", "Catatan reviu; RKA perbaikan", "30/09/2027", "100% koreksi diselesaikan", I.rka),
        ] },
        { kode: "2.2", judul: "Menyusun RKA-OPD Perubahan 2027", catatan: "Di Form bernomor 2.1 (kode ganda dengan RKA 2028; nomor 2.2 tidak ada). Ditulis 2.2 supaya setiap kode unik. Jadwal DKP (31 Agu–30 Sep) lebih lambat dari batas Instrumen: usulan DPA Perubahan 1 Jul (D2 no.17) dan reviu RKA Perubahan 1 Agu (D2 no.19).", baris: [
          b("2.2.1", "Menelaah KUA-PPAS Perubahan dan pedoman RKA Perubahan", "Pemahaman pagu dan ketentuan", "KUA-PPAS; SE penyusunan RKA; notulen", "31/08/2027", "Seluruh bidang menerima pagu", I.rkaPerubahan, "Di Form: 2.1.1."),
          b("2.2.2", "Menyusun KAK, RAB dan usulan belanja APBD Perubahan", "Kewajaran sesuai SSH/SBU/ASB", "KAK; RAB; dukungan harga", "15/09/2027", "100% subkegiatan memiliki KAK dan RAB", I.rkaPerubahan, "Di Form: 2.1.2."),
          b("2.2.3", "Menginput dan menyampaikan RKA APBD Perubahan", "Ketepatan kode rekening dan sumber dana", "RKA; bukti input SIPD", "22/09/2027", "Tidak ada salah rekening", I.rkaPerubahan, "Di Form: 2.1.3."),
          b("2.2.4", "Memperbaiki hasil reviu APIP/TAPD", "Tindak lanjut koreksi", "Catatan reviu; RKA perbaikan", "30/09/2027", "100% koreksi diselesaikan", I.reviuRkaPerubahan, "Di Form: 2.1.4."),
        ] },
        { kode: "2.3", judul: "Pengesahan DPA-OPD APBD Perubahan", catatan: "Tidak ada padanan di Instrumen.", baris: [
          b("2.3.1", "Menyusun rancangan DPA", "Kesesuaian DPA dengan APBD", "Rancangan DPA; penjabaran APBD", "15/09/2027", "Selisih pagu = 0", kh(2)),
          b("2.3.2", "Memverifikasi DPA bersama TAPD", "Kelengkapan rencana penarikan", "Berita acara verifikasi", "23/09/2027", "100% koreksi diselesaikan", kh(2)),
          b("2.3.3", "Menerima pengesahan DPA", "DPA sah", "DPA ditandatangani TAPD", "31/10/2027", "DPA diterima sebelum 1 Januari", kh(2)),
        ] },
        { kode: "2.4", judul: "Menyusun Anggaran Kas", catatan: "Tidak ada padanan di Instrumen.", baris: [
          b("2.4.1", "Menghimpun jadwal kegiatan bidang", "Kebutuhan kas bulanan", "Jadwal kegiatan dan pengadaan", "05/01/2027", "100% subkegiatan terjadwal", kh(2)),
          b("2.4.2", "Menyusun dan menyampaikan anggaran kas", "Keselarasan kas dengan jadwal", "Anggaran kas; surat pengantar", "10/01/2027", "Total sama dengan DPA", kh(2)),
          b("2.4.3", "Menetapkan anggaran kas dan SPD", "Ketersediaan dana", "Anggaran kas sah; SPD", "15/01/2027", "SPD triwulan I tersedia", kh(2)),
        ] },
        { kode: "2.5", judul: "Menetapkan Pejabat Pengelola Keuangan", catatan: `${TA_LALU} Langkahnya: D3 no.1 (25 Des 2027).`, baris: [
          b("2.5.1", "Mengidentifikasi calon pejabat", "Pemenuhan syarat dan kompetensi", "Daftar calon; sertifikat", "02/01/2027", "100% calon memenuhi syarat", kh(2)),
          b("2.5.2", "Menetapkan SK dan spesimen", "Legalitas kewenangan", "SK; spesimen tanda tangan", "05/01/2027", "Tidak ada jabatan kosong", kh(2)),
          b("2.5.3", "Membagi tugas dan memberi pengarahan", "Pemahaman tugas dan pemisahan fungsi", "Uraian tugas; notulen", "08/01/2027", "Tidak ada rangkap fungsi yang dilarang", kh(2)),
        ] },
        { kode: "2.6", judul: "Merealisasikan Anggaran Semester I", catatan: "Realisasi anggaran adalah aspek keluaran, bukan langkah prosedural Instrumen.", baris: [
          b("2.6.1", "Melaksanakan kegiatan dan pencairan triwulan I", "Realisasi terhadap anggaran kas", "SP2D; laporan triwulan I", "10/04/2027", "≥ 90% target triwulan I", kh(2)),
          b("2.6.2", "Mengendalikan deviasi", "Rapat evaluasi bulanan", "Notulen; daftar tindak lanjut", "31/05/2027", "100% deviasi > 10% punya solusi", kh(2)),
          b("2.6.3", "Menutup realisasi semester I", "Pertanggungjawaban lengkap", "SPJ; rekonsiliasi", "30/06/2027", "Tidak ada SPJ tertunda", kh(2)),
          b("2.6.4", "Menyusun LRA semester I dan prognosis", "Ketepatan laporan", "LRA semester I; prognosis", "10/07/2027", "Cocok dengan hasil rekonsiliasi", kh(2)),
        ] },
        { kode: "2.7", judul: "Menyelesaikan Realisasi Akhir Tahun", baris: [
          b("2.7.1", "Mengevaluasi sisa target semester II", "Rencana percepatan", "Matriks percepatan", "31/07/2027", "100% subkegiatan tertinggal punya rencana", I.evaluasiRealisasi, "Instrumen D2 no.16: evaluasi realisasi paling lambat akhir triwulan II."),
          b("2.7.2", "Menyesuaikan melalui perubahan anggaran", "Kesesuaian DPPA", "DPPA; usulan perubahan", "30/09/2027", "Perubahan disertai justifikasi", kh(2), "Hasil perubahan anggaran (DPPA); penyusunan RKA Perubahan ada di 2.2."),
          b("2.7.3", "Memproses seluruh tagihan akhir tahun", "Ketepatan SPP/SPM", "SPP; SPM; SP2D", "20/12/2027", "Tidak ada tunda bayar", kh(2)),
          b("2.7.4", "Menyetor sisa kas dan rekonsiliasi", "Penutupan kas dan realisasi", "STS; BKU; berita acara rekonsiliasi", "31/12/2027", "Keuangan ≥ 95%, fisik 100%, sisa UP disetor", kh(2), "Penutupan TA 2027; padanan Instrumen D9 no.8 (10 Jan setelah TA berakhir) jatuh di tahun kerja 2028."),
        ] },
      ],
    },
    {
      no: 3, nama: "Pengadaan Barang dan Jasa",
      kelompok: [
        { kode: "3.1", judul: "Menyusun dan Mengumumkan RUP", baris: [
          b("3.1.1", "Mengidentifikasi kebutuhan pengadaan", "Kebutuhan sesuai DPA", "Daftar kebutuhan bidang", "08/01/2027", "100% belanja pengadaan teridentifikasi", I.kebutuhanKak),
          b("3.1.2", "Menentukan paket, metode dan jadwal", "Tidak ada pemecahan paket", "Matriks paket", "20/01/2027", "100% paket punya metode dan jadwal", kh(3), `${TA_LALU} Langkahnya: D3 no.4 (RUP, 30 Des 2027).`),
          b("3.1.3", "Mengumumkan RUP", "Kelengkapan SiRUP", "Tangkapan layar SiRUP", "31/01/2027", "100% pagu terumumkan", kh(3), `${TA_LALU} Langkahnya: D3 no.4 (RUP, 30 Des 2027).`),
        ] },
        { kode: "3.2", judul: "Menyusun Dokumen Persiapan Pengadaan", baris: [
          b("3.2.1", "Menyusun spesifikasi teknis/KAK", "Kejelasan mutu, volume dan waktu", "Spesifikasi; KAK", "31/01/2027", "100% paket memiliki spesifikasi", I.kebutuhanKak),
          b("3.2.2", "Menyusun HPS dan referensi harga", "Kewajaran harga", "HPS; survei harga", "15/02/2027", "Sumber harga terdokumentasi", I.dokPemilihan),
          b("3.2.3", "Menyusun rancangan kontrak dan menetapkan dokumen", "Kelengkapan klausul", "Rancangan kontrak; persetujuan PPK", "28/02/2027", "100% dokumen disetujui", I.dokPemilihan),
        ] },
        { kode: "3.3", judul: "Melaksanakan Pemilihan Penyedia", baris: [
          b("3.3.1", "Menyampaikan permintaan pemilihan", "Kelengkapan berkas", "Surat permintaan; lampiran", "31/03/2027", "Tidak ada berkas dikembalikan", I.pemilihan),
          b("3.3.2", "Melaksanakan e-purchasing/pemilihan penyedia", "Kesesuaian metode; PDN dan UMK-K", "Riwayat SPSE/e-katalog; TKDN", "31/05/2027", "100% sesuai metode dan target PDN", I.pemilihan),
          b("3.3.3", "Menerbitkan SPPBJ, kontrak/SP", "Legalitas ikatan", "SPPBJ; kontrak; SPMK", "30/06/2027", "100% paket berkontrak", I.kontrak),
        ] },
        { kode: "3.4", judul: "Mengendalikan Kontrak", baris: [
          b("3.4.1", "Rapat persiapan pelaksanaan kontrak", "Kesepahaman jadwal dan mutu", "Notulen", "31/07/2027", "Seluruh kontrak memiliki jadwal serah terima", I.precon),
          b("3.4.2", "Memantau progres dan mutu", "Deviasi jadwal dan mutu", "Laporan progres; foto", "30/11/2027", "Deviasi ditangani 100%", I.kendaliWaktu),
          b("3.4.3", "Memeriksa dan serah terima hasil", "Kesesuaian volume dan spesifikasi", "BA pemeriksaan; BAST", "15/12/2027", "Tidak ada kekurangan volume/mutu", I.pho),
        ] },
        { kode: "3.5", judul: "Mencatat Realisasi dan Menilai Penyedia", baris: [
          b("3.5.1", "Mencatat realisasi pada SPSE", "Kelengkapan pencatatan", "Data e-kontrak/pencatatan", "20/12/2027", "100% paket tercatat", kh(3), "Tidak ada padanan di Instrumen."),
          b("3.5.2", "Menilai kinerja penyedia", "Penilaian dalam SIKaP", "Hasil penilaian", "27/12/2027", "100% penyedia dinilai", kh(3), "Tidak ada padanan di Instrumen."),
          b("3.5.3", "Mengarsipkan dokumen pengadaan", "Kelengkapan arsip", "Daftar arsip; berkas digital", "31/12/2027", "100% paket terarsip", I.dokumentasi),
        ] },
      ],
    },
    {
      no: 4, nama: "Pelayanan Publik",
      kelompok: [
        { kode: "4.1", judul: "Menetapkan Standar Pelayanan", baris: [
          b("4.1.1", "Menginventarisasi jenis layanan", "Daftar layanan lengkap", "Daftar layanan", "08/01/2027", "100% layanan terdata", I.standarPelayanan),
          b("4.1.2", "Menyusun rancangan standar dan SOP", "Komponen standar pelayanan", "Rancangan SP dan SOP", "15/01/2027", "Persyaratan, waktu, biaya dan alur jelas", I.standarPelayanan),
          b("4.1.3", "Melaksanakan Forum Konsultasi Publik", "Keterlibatan pengguna layanan", "Daftar hadir; berita acara", "22/01/2027", "Masukan ditindaklanjuti 100%", I.standarPelayanan, "Tahap penyusunan standar pelayanan."),
          b("4.1.4", "Menetapkan dan mempublikasikan", "SK dan maklumat", "SK; maklumat; laman/papan informasi", "31/01/2027", "100% layanan dipublikasikan", I.standarPelayanan),
        ] },
        { kode: "4.2", judul: "Memantau Pasokan dan Harga Pangan", catatan: "Program teknis urusan pangan, tidak ada di Instrumen.", baris: [
          b("4.2.1", "Menetapkan enumerator, pasar dan komoditas", "Cakupan pemantauan", "SK/surat tugas; daftar pasar", "15/01/2027", "Seluruh lokasi memiliki petugas", kh(4)),
          b("4.2.2", "Mengumpulkan dan menginput data", "Ketepatan input berkala", "Bukti input panel harga", "31/12/2027", "100% periode terisi tepat waktu", kh(4)),
          b("4.2.3", "Menganalisis gejolak dan memberi peringatan dini", "Respons terhadap kenaikan harga", "Analisis; nota dinas", "31/12/2027", "100% gejolak direkomendasikan tindakannya", kh(4)),
          b("4.2.4", "Merekap laporan tahunan", "Konsistensi data", "Laporan rekapitulasi", "31/12/2027", "Data lengkap dan tervalidasi", kh(4)),
        ] },
        { kode: "4.3", judul: "Mengelola Cadangan Pangan Pemerintah Daerah", catatan: "Program teknis urusan pangan, tidak ada di Instrumen.", baris: [
          b("4.3.1", "Menghitung kebutuhan dan menetapkan target CPPD", "Dasar perhitungan cadangan", "Perkada/SK; kertas kerja", "28/02/2027", "Target sesuai ketentuan", kh(4)),
          b("4.3.2", "Mengadakan cadangan pangan", "Jumlah dan mutu", "Kontrak/kerja sama; BAST", "30/06/2027", "100% volume dan mutu sesuai", kh(4)),
          b("4.3.3", "Menyimpan dan memelihara stok", "Keamanan dan susut stok", "Kartu stok; BA opname", "31/10/2027", "Selisih stok tidak terjelaskan = 0", kh(4)),
          b("4.3.4", "Menyalurkan dan melaporkan", "Ketepatan sasaran", "Daftar penerima; BAST; laporan", "30/11/2027", "100% penerima terverifikasi", kh(4)),
        ] },
        { kode: "4.4", judul: "Melaksanakan Gerakan Pangan Murah", catatan: "Program teknis urusan pangan, tidak ada di Instrumen.", baris: [
          b("4.4.1", "Menyusun jadwal dan lokasi", "Prioritas wilayah rawan/harga tinggi", "Jadwal; analisis lokasi", "31/01/2027", "100% lokasi berbasis data", kh(4)),
          b("4.4.2", "Berkoordinasi dengan pemasok", "Ketersediaan komoditas", "Notulen; komitmen pemasok", "28/02/2027", "Pemasok terkonfirmasi", kh(4)),
          b("4.4.3", "Melaksanakan GPM", "Keterlaksanaan sesuai jadwal", "Dokumentasi; rekap transaksi", "30/11/2027", "100% jadwal terlaksana", kh(4)),
          b("4.4.4", "Mengevaluasi dampak", "Manfaat bagi masyarakat dan harga", "Laporan evaluasi", "15/12/2027", "Setiap kegiatan memiliki laporan", kh(4)),
        ] },
        { kode: "4.5", judul: "Mengawasi Keamanan Pangan Segar", catatan: "Program teknis urusan pangan, tidak ada di Instrumen.", baris: [
          b("4.5.1", "Menyusun rencana pengawasan dan sampel", "Cakupan berbasis risiko", "Rencana sampling", "31/01/2027", "Target sampel ditetapkan", kh(4)),
          b("4.5.2", "Mengambil dan menguji sampel", "Pelaksanaan pengujian", "BA sampel; hasil uji", "30/11/2027", "100% target sampel diuji", kh(4)),
          b("4.5.3", "Melayani registrasi PSAT", "Kepatuhan SLA", "Register permohonan; sertifikat", "15/12/2027", "100% selesai sesuai SLA", kh(4)),
          b("4.5.4", "Menindaklanjuti hasil tidak memenuhi syarat", "Pembinaan dan penanganan", "Surat tindak lanjut", "15/12/2027", "100% temuan ditindaklanjuti", kh(4)),
        ] },
        { kode: "4.6", judul: "Mengelola Pengaduan dan Kepuasan", baris: [
          b("4.6.1", "Menunjuk pengelola dan menyediakan kanal", "Kanal aktif", "SK admin; publikasi kanal", "31/01/2027", "Kanal aktif dan diketahui publik", I.pengaduan),
          b("4.6.2", "Melaksanakan SKM", "Nilai kepuasan", "Kuesioner; laporan SKM", "30/11/2027", "Nilai ≥ 76,61", I.skm),
          b("4.6.3", "Menangani pengaduan", "Waktu respons", "Rekap SP4N-LAPOR", "15/12/2027", "100% direspons sesuai batas waktu", I.pengaduan),
          b("4.6.4", "Menindaklanjuti dan mempublikasikan hasil", "Perbaikan layanan", "Rencana tindak; publikasi", "15/12/2027", "100% rencana tindak dijalankan", I.skm, "Tindak lanjut dan publikasi hasil SKM."),
        ] },
      ],
    },
    {
      no: 5, nama: "Manajemen ASN",
      kelompok: [
        { kode: "5.1", judul: "Memutakhirkan Peta Jabatan", baris: [
          b("5.1.1", "Mengumpulkan data jabatan", "Kelengkapan isian jabatan", "Formulir Anjab/ABK", "31/01/2027", "100% jabatan terisi", I.anjab),
          b("5.1.2", "Menganalisis beban kerja", "Kebutuhan pegawai", "Kertas kerja ABK", "28/02/2027", "Selisih kebutuhan teridentifikasi", I.anjab),
          b("5.1.3", "Menetapkan dan menyampaikan peta jabatan", "Pengesahan", "Peta jabatan; surat penyampaian", "31/03/2027", "Dokumen diverifikasi bagian organisasi", I.anjab),
        ] },
        { kode: "5.2", judul: "Menyusun SKP", baris: [
          b("5.2.1", "Melakukan dialog kinerja", "Pembagian peran sesuai PK", "Matriks peran hasil; notulen", "15/01/2027", "100% unit melaksanakan dialog", I.skp),
          b("5.2.2", "Menyusun SKP pada e-Kinerja", "Kesesuaian rencana hasil kerja", "SKP draf", "24/01/2027", "100% ASN mengajukan SKP", I.skp),
          b("5.2.3", "Menyetujui SKP", "Persetujuan pejabat penilai", "SKP disetujui", "31/01/2027", "100% SKP disetujui", I.skp),
        ] },
        { kode: "5.3", judul: "Menyampaikan LHKPN dan Kewajiban Integritas", baris: [
          b("5.3.1", "Memutakhirkan daftar wajib lapor", "Keakuratan daftar", "SK wajib lapor", "15/01/2027", "Daftar lengkap", kh(5), "LHKPN tidak ada di Instrumen."),
          b("5.3.2", "Menandatangani pakta integritas", "Komitmen integritas", "Pakta integritas", "31/01/2027", "100% ASN menandatangani", I.integritas, "Instrumen meletakkan pakta integritas di D8 no.3."),
          b("5.3.3", "Menyampaikan dan memantau LHKPN", "Kepatuhan lapor", "Tanda terima LHKPN", "31/03/2027", "100% patuh", kh(5), "LHKPN tidak ada di Instrumen."),
        ] },
        { kode: "5.4", judul: "Mengembangkan Kompetensi ASN", baris: [
          b("5.4.1", "Menganalisis kebutuhan kompetensi", "Kesenjangan kompetensi", "Dokumen AKPK", "28/02/2027", "100% ASN terpetakan", I.kompetensi),
          b("5.4.2", "Menyusun rencana pengembangan", "Prioritas pelatihan", "Rencana diklat", "31/03/2027", "Setiap ASN punya rencana", I.kompetensi),
          b("5.4.3", "Melaksanakan pelatihan/pembelajaran", "Capaian JP", "Surat tugas; sertifikat", "30/11/2027", "≥ 90% rencana terlaksana", I.kompetensi),
          b("5.4.4", "Merekap dan mengevaluasi", "Pemenuhan JP", "Rekap JP; evaluasi", "15/12/2027", "Min. 20 JP per ASN atau sesuai ketentuan", I.kompetensi),
        ] },
        { kode: "5.5", judul: "Menegakkan Disiplin dan Evaluasi Kinerja", baris: [
          b("5.5.1", "Memantau kehadiran bulanan", "Disiplin kehadiran", "Rekap presensi", "31/12/2027", "Kehadiran ≥ 95%", kh(5), "Tidak ada padanan di Instrumen."),
          b("5.5.2", "Membina pelanggaran disiplin", "Tindak lanjut", "Berita acara pembinaan", "31/12/2027", "100% pelanggaran diproses", I.disiplin),
          b("5.5.3", "Mengevaluasi kinerja periodik", "Umpan balik dan predikat", "Hasil evaluasi e-Kinerja", "31/12/2027", "100% ASN dinilai", I.skp),
        ] },
      ],
    },
    {
      no: 6, nama: "Optimalisasi Barang Milik Daerah",
      kelompok: [
        { kode: "6.1", judul: "Menetapkan Pengelola Barang", baris: [
          b("6.1.1", "Mengusulkan nama pengelola barang", "Kesesuaian kompetensi", "Nota usulan", "10/01/2027", "Seluruh peran diusulkan", I.fisikAset, "Instrumen D8 no.11: SK pejabat pengelola aset."),
          b("6.1.2", "Menetapkan SK", "Legalitas", "SK pengurus barang", "25/01/2027", "SK ditetapkan", I.fisikAset, "Instrumen D8 no.11: SK pejabat pengelola aset."),
          b("6.1.3", "Serah terima tugas dan data aset", "Kesinambungan data", "BA serah terima; daftar BMD", "31/01/2027", "100% data diserahterimakan", I.catatBmd),
        ] },
        { kode: "6.2", judul: "Melaksanakan Inventarisasi", baris: [
          b("6.2.1", "Menyusun jadwal dan tim inventarisasi", "Kesiapan inventarisasi", "Surat tugas; jadwal", "31/03/2027", "Seluruh lokasi terjadwal", I.inventarisasi),
          b("6.2.2", "Memeriksa fisik aset", "Keberadaan dan kondisi", "Kertas kerja; foto; label", "31/07/2027", "100% aset diperiksa", I.inventarisasi),
          b("6.2.3", "Merekonsiliasi dengan KIB/KIR", "Kecocokan data", "Daftar selisih", "31/08/2027", "100% selisih dijelaskan", I.inventarisasi),
          b("6.2.4", "Menetapkan hasil dan memutakhirkan data", "Data mutakhir", "BA inventarisasi; KIB/KIR", "30/09/2027", "Data aplikasi sesuai fisik", I.inventarisasi),
        ] },
        { kode: "6.3", judul: "Menertibkan Penggunaan Aset", catatan: "Pengendalian fisik atas aset: Instrumen D8 no.11.", baris: [
          b("6.3.1", "Mengidentifikasi pengguna aset", "Status penggunaan", "Daftar pemegang aset", "30/04/2027", "100% aset teridentifikasi", I.fisikAset),
          b("6.3.2", "Membuat atau memperbarui BAST", "Penanggung jawab aset", "BAST; SK penggunaan", "31/05/2027", "100% memiliki BAST", I.fisikAset),
          b("6.3.3", "Menarik aset dari pihak tidak berhak", "Penertiban", "Surat penarikan; BA pengembalian", "30/06/2027", "100% kasus ditindaklanjuti", I.fisikAset),
        ] },
        { kode: "6.4", judul: "Mengamankan dan Memanfaatkan Aset", baris: [
          b("6.4.1", "Menyusun jadwal pemeliharaan", "Rencana pemeliharaan", "Jadwal; kartu pemeliharaan", "28/02/2027", "Aset prioritas terjadwal", kh(6), "Pemeliharaan aset tidak ada di Instrumen."),
          b("6.4.2", "Melaksanakan pemeliharaan dan pengamanan", "Kondisi dan keamanan aset", "Bukti pemeliharaan; dokumen kepemilikan", "30/11/2027", "≥ 95% jadwal terlaksana", kh(6), "Pemeliharaan aset tidak ada di Instrumen."),
          b("6.4.3", "Mengusulkan pemanfaatan/penghapusan", "Penanganan aset idle atau rusak", "Surat usulan; daftar aset", "15/12/2027", "100% aset idle/rusak berat ada rencana", I.hapusBmd),
        ] },
        { kode: "6.5", judul: "Menyusun RKBMD 2028", baris: [
          b("6.5.1", "Menelaah ketersediaan dan kondisi aset", "Dasar kebutuhan", "Daftar aset; analisis kebutuhan", "31/05/2027", "Tidak ada duplikasi usulan", I.rkbmd),
          b("6.5.2", "Menyusun usulan RKBMD", "Kesesuaian standar barang", "Usulan RKBMD", "30/06/2027", "100% usulan sesuai standar", I.rkbmd),
          b("6.5.3", "Menyampaikan dan memperbaiki hasil telaah", "Persetujuan RKBMD", "Hasil telaah; RKBMD", "31/07/2027", "100% koreksi diselesaikan", I.rkbmd),
        ] },
        { kode: "6.6", judul: "Menyusun Laporan BMD dan Rekonsiliasi", baris: [
          b("6.6.1", "Menyusun laporan barang semester I", "Ketepatan laporan semester", "Laporan semester I", "10/07/2027", "Mutasi semester I tercatat 100%", I.catatBmd),
          b("6.6.2", "Mencatat mutasi dan penyusutan akhir tahun", "Kelengkapan mutasi", "Daftar mutasi; BAST", "10/01/2028", "100% mutasi tercatat", I.catatBmd),
          b("6.6.3", "Rekonsiliasi dan menyampaikan laporan tahunan", "Kecocokan dengan neraca", "BA rekonsiliasi; laporan tahunan", "31/01/2028", "Selisih = 0", I.catatBmd),
        ] },
      ],
    },
    {
      no: 7, nama: "Penguatan APIP (Sistem Pengendalian Internal Pemerintah)",
      kelompok: [
        { kode: "7.1", judul: "Membentuk Satgas SPIP", baris: [
          b("7.1.1", "Menyusun usulan Satgas", "Keterwakilan unit", "Nota usulan", "10/01/2027", "Seluruh bidang terwakili", I.satgasSpip),
          b("7.1.2", "Menetapkan SK Satgas", "Legalitas dan uraian tugas", "SK Satgas", "20/01/2027", "SK ditetapkan", I.satgasSpip),
          b("7.1.3", "Menyusun rencana kerja dan sosialisasi", "Pemahaman pegawai", "Rencana kerja; daftar hadir", "31/01/2027", "Sosialisasi terlaksana", I.rencanaKerjaSpip),
        ] },
        { kode: "7.2", judul: "Menyusun Register Risiko", baris: [
          b("7.2.1", "Menetapkan konteks dan selera risiko", "Sasaran yang dinilai", "Formulir penetapan konteks", "31/01/2027", "100% sasaran strategis tercakup", I.konteksRisiko),
          b("7.2.2", "Mengidentifikasi risiko", "Risiko strategis, operasional, korupsi", "Daftar risiko; notulen", "15/02/2027", "100% program memiliki identifikasi", I.identifikasiRisiko),
          b("7.2.3", "Menganalisis dan menetapkan register", "Skala dampak dan kemungkinan", "Register dan peta risiko", "28/02/2027", "Register disahkan pimpinan", I.identifikasiRisiko),
        ] },
        { kode: "7.3", judul: "Menyusun Rencana Tindak Pengendalian", baris: [
          b("7.3.1", "Menilai pengendalian yang ada", "Celah pengendalian", "Kertas kerja", "10/03/2027", "100% risiko prioritas dinilai", I.rtp),
          b("7.3.2", "Merancang tindakan, PIC dan jadwal", "Kelayakan RTP", "Rancangan RTP", "20/03/2027", "Setiap RTP memiliki PIC", I.rtp),
          b("7.3.3", "Menetapkan dan mengomunikasikan RTP", "Pengesahan", "RTP; bukti sosialisasi", "31/03/2027", "RTP ditetapkan", I.rtp),
        ] },
        { kode: "7.4", judul: "Memantau Pengendalian", baris: [
          b("7.4.1", "Pemantauan triwulan I", "Pelaksanaan RTP", "Laporan triwulan I", "10/04/2027", "Disampaikan tepat waktu", I.profilRisiko),
          b("7.4.2", "Pemantauan triwulan II", "Pelaksanaan RTP", "Laporan triwulan II", "10/07/2027", "Disampaikan tepat waktu", I.profilRisiko),
          b("7.4.3", "Pemantauan triwulan III", "Pelaksanaan RTP", "Laporan triwulan III", "10/10/2027", "Disampaikan tepat waktu", I.profilRisiko),
          b("7.4.4", "Pemantauan akhir tahun", "Efektivitas pengendalian", "Laporan tahunan", "31/12/2027", "RTP terlaksana ≥ 90%", I.laporanSpip),
        ] },
        { kode: "7.5", judul: "Menindaklanjuti Temuan APIP/BPK", catatan: "Instrumen mengukur tindak lanjut dari tanggal LHP diterima (peristiwa OPD), bukan tanggal tetap.", baris: [
          b("7.5.1", "Menginventarisasi temuan dan rekomendasi", "Daftar temuan", "Matriks temuan; LHP", "31/01/2027", "100% temuan terdata", I.rencanaTlLhp),
          b("7.5.2", "Menyusun rencana aksi penyelesaian", "PIC dan tenggat", "Rencana aksi", "15/02/2027", "100% rekomendasi memiliki PIC", I.rencanaTlLhp),
          b("7.5.3", "Menindaklanjuti dan mengunggah bukti", "Penyelesaian dalam 60 hari sejak LHP", "Bukti setor/perbaikan", "30/11/2027", "100% ditindaklanjuti sesuai tenggat", I.tindakLanjut),
          b("7.5.4", "Memantau status penyelesaian", "Status dari APIP/BPK", "Berita acara pemutakhiran", "31/12/2027", "Status sesuai rekomendasi", I.laporTlLhp),
        ] },
      ],
    },
    {
      no: 8, nama: "Pelaporan dan Pertanggungjawaban",
      kelompok: [
        { kode: "8.1", judul: "Menyampaikan LPJ Bendahara", baris: [
          b("8.1.1", "Menutup BKU setiap bulan", "Kelengkapan pencatatan", "BKU; bukti transaksi", "31/12/2026", "12 penutupan lengkap", I.tutupKas),
          b("8.1.2", "Rekonsiliasi kas dan bank", "Kecocokan saldo", "Rekening koran; BA pemeriksaan kas", "05/01/2027", "Selisih = 0", I.tutupKas),
          b("8.1.3", "Verifikasi PPK-SKPD", "Keabsahan SPJ", "Lembar verifikasi", "15/01/2027", "100% SPJ terverifikasi", kh(9), "Tidak ada padanan di Instrumen."),
          b("8.1.4", "Menyampaikan LPJ fungsional", "Tanggal penyampaian", "Tanda terima LPJ", "25/01/2027", "12 dari 12 tepat waktu", kh(9), "Tidak ada padanan di Instrumen."),
        ] },
        { kode: "8.2", judul: "Melaporkan Evaluasi Triwulanan", catatan: "Instrumen: laporan capaian kinerja triwulanan, D8 no.14 (berkala, tgl 10 setelah triwulan).", baris: [
          b("8.2.1", "Laporan triwulan I", "Capaian fisik, keuangan, kinerja", "Laporan dan eviden", "10/04/2027", "Lengkap dan valid", I.capaianTriwulan),
          b("8.2.2", "Laporan triwulan II", "Capaian dan tindak lanjut", "Laporan dan eviden", "10/07/2027", "Lengkap dan valid", I.capaianTriwulan),
          b("8.2.3", "Laporan triwulan III", "Capaian dan tindak lanjut", "Laporan dan eviden", "10/10/2027", "Lengkap dan valid", I.capaianTriwulan),
          b("8.2.4", "Laporan triwulan IV", "Capaian akhir", "Laporan dan eviden", "25/12/2027", "Lengkap dan valid", I.capaianTriwulan),
        ] },
        { kode: "8.3", judul: "Menyusun Laporan Kinerja (LKPD)", catatan: "Judul Form \"LKPD\", isinya LKjIP/LAKIP (Instrumen D9 no.14).", baris: [
          b("8.3.1", "Mengumpulkan data capaian", "Kelengkapan data dukung", "Data kinerja bidang", "10/01/2027", "100% indikator ada data", I.lakip),
          b("8.3.2", "Menganalisis capaian dan efisiensi", "Kualitas analisis", "Draf LKjIP", "20/01/2027", "Penyebab dan solusi diuraikan", I.lakip),
          b("8.3.3", "Reviu internal dan penyampaian", "Ketepatan LKjIP", "Catatan reviu; LKjIP; tanda terima", "31/01/2027", "Koreksi 100% diselesaikan", I.lakip),
        ] },
        { kode: "8.4", judul: "Menyampaikan Bahan LPPD", baris: [
          b("8.4.1", "Menunjuk PIC IKK", "Penanggung jawab data", "Surat tugas", "15/01/2027", "100% IKK memiliki PIC", I.ikk),
          b("8.4.2", "Mengisi IKK dan mengunggah eviden", "Kesesuaian definisi operasional", "Isian IKK; eviden", "25/01/2027", "100% IKK terisi", I.ikk),
          b("8.4.3", "Memperbaiki hasil reviu dan menyampaikan", "Validitas data", "Catatan reviu; tanda terima", "15/02/2027", "Lolos reviu", I.ikk),
        ] },
        { kode: "8.5", judul: "Menyusun Laporan Keuangan OPD", baris: [
          b("8.5.1", "Rekonsiliasi pendapatan, belanja, persediaan dan aset", "Kecocokan data akuntansi", "BA rekonsiliasi; BA stock opname", "31/01/2027", "Selisih = 0", I.rekonLk),
          b("8.5.2", "Menyusun jurnal penyesuaian dan draf LK", "Kesesuaian SAP", "Jurnal; draf LRA, LO, Neraca, LPE, CaLK", "15/02/2027", "Seluruh komponen lengkap", I.lkOpd),
          b("8.5.3", "Menandatangani dan menyampaikan LK SKPD", "Pertanggungjawaban Kepala Dinas", "LK final; pernyataan tanggung jawab", "28/02/2027", "Tanpa koreksi material", I.lkOpd, "Di Form tertulis 29/02/2027; 2027 bukan tahun kabisat."),
        ] },
      ],
    },
  ],
};

# 0002. Operator OPD mengajukan atas nama OPD, tanpa persetujuan Kepala OPD

- Tanggal: 18 Des 2026
- Status: diterima
- Menjawab: K-1 ([ANALISIS-SUMBER.md](../ANALISIS-SUMBER.md))

## Konteks

Pedoman Teknis 10.1 menyebut "Pimpinan PD menyampaikan laporan monitoring dan evaluasi KSKK". Pertanyaannya: apakah setiap isian operator harus disetujui Kepala OPD dulu sebelum diajukan ke Sekretariat?

## Keputusan

**Operator PD mewakili Kepala OPD.** Dokumen dan isian yang diajukan operator dianggap sudah mewakili OPD itu sendiri. Tidak ada tahap persetujuan Kepala OPD.

Alur langkah: **Operator mengisi dan mengajukan → Sekretariat memeriksa → Sekretaris Tim menetapkan.**

## Pengaman (pertimbangan)

1. **Penunjukan resmi.** Akun operator dibuat Admin ([0011](0011-akun-hanya-admin.md)) dengan mencatat dasar penunjukannya (nomor surat tugas/SK Kepala OPD). Pelimpahan inilah yang memenuhi ketentuan "Pimpinan PD menyampaikan" pada Pedoman 10.1.
2. **Kepala OPD tetap memantau.** Peran `kepala_opd` melihat semua isian, pengajuan, dan pengembalian OPD-nya, serta boleh mengisi dan mengajukan sendiri. Kepala OPD tidak wajib menyetujui.
3. **Jejak pengaju.** Setiap pengajuan menyimpan siapa yang mengajukan (nama dan peran) dan atas nama OPD apa, di riwayat langkah dan log audit.

## Akibat

- Mesin status langkah tidak punya status "menunggu Kepala OPD".
- Menu `kepala_opd` "Tinjau & ajukan isian" berubah menjadi pemantauan, dan memakai halaman Rencana aksi yang sama dengan operator.
- Modul Pengguna (M1) perlu kolom dasar penunjukan untuk akun operator.

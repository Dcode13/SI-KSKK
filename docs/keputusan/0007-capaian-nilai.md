# 0007. Angka utama adalah capaian nilai

- Tanggal: 19 Des 2026
- Status: diterima. Melengkapi [keputusan 0005](0005-nilai-opd-rata-rata-dimensi.md); mengubah PN-09.

## Masalah

Dengan rata-rata langkah yang sudah dinilai saja, satu langkah bernilai 100 membuat OPD langsung tampil "100, Sangat Baik" dan berada di peringkat 1, walau 89 langkah lain belum dinilai.

## Keputusan

1. **Capaian nilai** menjadi angka utama di semua menu. Semua langkah dihitung; yang belum dinilai bernilai 0. Tingkatannya tetap: periode → langkah → dimensi → OPD, setiap tingkat berbobot sama. Setelah semua langkah dinilai, capaian sama dengan rata-rata pada keputusan 0005.
2. **Rata-rata langkah yang sudah dinilai** tetap ditampilkan sebagai angka pendamping (mutu pekerjaan yang sudah selesai).
3. **Kategori** OPD ditetapkan setelah semua dimensi punya nilai, dan diambil dari rata-rata langkah yang sudah dinilai. Bila diambil dari capaian, di pertengahan tahun semua OPD tampil "Sangat Kurang". Kategori satu dimensi menunggu semua langkahnya dinilai; kategori kabupaten menunggu semua OPD berkategori.
4. **Nilai kabupaten** = rata-rata capaian semua OPD, termasuk yang masih 0 (mengubah PN-09).
5. **Peringkat** menurut capaian. Capaian sama berperingkat sama; capaian 0 belum berperingkat.
6. **OPD boleh melihat peringkatnya sendiri** ("3 dari 14 OPD"), tanpa nama atau nilai OPD lain.
7. **Langkah bersyarat** ("jika ada pengaduan", "jika ada pembaruan regulasi") baru ikut dihitung bila OPD mengirimkannya. Tanpa ini OPD yang syaratnya tidak terjadi tidak akan pernah mencapai 100.

## Pantauan Koordinator

Tanda "nilai di bawah 75" dan "di bawah 55" (KO-01, KO-03) tetap memakai rata-rata yang sudah dinilai, karena capaian di awal tahun selalu rendah.

## Warna kategori (ditambahkan 19 Des 2026)

Sesuai tabel "Keterangan Kategori Kinerja KSKK", dipakai di semua menu: Sangat Baik ≥ 85 biru `#2E75B6` · Baik 70–84 hijau `#70AD47` · Cukup 55–69 kuning `#FFC000` · Kurang 40–54 merah muda `#FF7C80` · Sangat Kurang < 40 merah `#FF0000`. Nilai berkoma mengikuti batas bawah berikutnya (84,99 = Baik). Di grafik, capaian memakai biru tua netral; warna kategori hanya untuk rata-rata yang sudah dinilai.

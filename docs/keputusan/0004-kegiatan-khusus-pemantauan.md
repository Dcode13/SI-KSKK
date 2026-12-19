# 0004. Kegiatan khusus OPD hanya dipantau, tidak masuk nilai KSKK

- Tanggal: 19 Des 2026
- Status: diterima (mengubah butir 3 [keputusan 0001](0001-instrumen-sebagai-patokan.md) dan butir 3 [keputusan 0003](0003-instrumen-sebagai-kerangka.md))

## Konteks

"Kegiatan khusus OPD" (program teknis dinas yang tidak ada di Instrumen, mis. pemantauan harga pangan, CPPD, Gerakan Pangan Murah) bukan istilah dari SK, Pedoman, atau Instrumen. Konsep ini disusun dari tafsiran atas kalimat pengguna "instrumen kita jadikan patokan harusnya dihitung" dan dari Form KSKK DKP yang memuat program teknis.

Bila ikut dinilai:
- nilai antar-OPD tidak setara, karena OPD dengan banyak kegiatan khusus dinilai dengan ukuran yang ia susun sendiri
- SK (diktum KETIGA) dan Instrumen hanya mengatur kecepatan dan ketepatan tahapan APBD dan tata kelola yang standar untuk semua OPD

## Keputusan

1. **Nilai KSKK hanya dihitung dari langkah Instrumen.**
2. Kegiatan khusus OPD **tetap ada sebagai pemantauan**: diusulkan OPD, disahkan Sekretariat, diisi realisasi dan buktinya, dan terlihat oleh Tim. Pemeriksaan tetap boleh dilakukan, tetapi usulan dan penetapan ketepatannya tidak masuk nilai.
3. Di aplikasi, setiap langkah membawa penanda `dinilai` (`susunLangkahOpd`): `true` untuk langkah Instrumen, `false` untuk kegiatan khusus. Fungsi hitung nilai (PN-04 dst.) wajib menyaring dengan penanda ini.

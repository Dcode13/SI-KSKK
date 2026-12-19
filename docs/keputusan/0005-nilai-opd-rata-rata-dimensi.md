# 0005. Nilai OPD = rata-rata nilai dimensi

- Tanggal: 19 Des 2026
- Status: diterima; angka utamanya dilengkapi [keputusan 0007](0007-capaian-nilai.md) (menjawab K-3, [ANALISIS-PROTOTIPE.md](../ANALISIS-PROTOTIPE.md) PN-08)

## Keputusan

Nilai KSKK satu OPD dihitung bertingkat. Fungsinya satu, `hitungNilaiOpd` di `src/modules/penilaian/nilai.ts`, dipakai semua menu (PN-11).

1. **Nilai langkah** = (kecepatan + ketepatan) / 2, ditetapkan Sekretaris dan dibekukan (PN-04). Bila kecepatan tidak bisa dihitung, nilai = ketepatan.
   - Langkah berkala: nilai langkah = rata-rata periode yang sudah dihitung, supaya langkah bulanan tidak berbobot 12 kali.
   - Belum dikirim dan sudah lewat batas lebih dari 7 hari: nilai periode **0** (PN-05).
   - Masih diproses (diajukan, diperiksa, dikembalikan) atau belum jatuh tempo: belum dihitung (PN-06).
2. **Nilai dimensi** = rata-rata nilai langkah yang sudah dihitung di dimensi itu (PN-07).
3. **Nilai OPD** = rata-rata nilai dimensi yang sudah punya nilai. Setiap dimensi berbobot sama, berapa pun jumlah langkahnya.
4. Kategori: ≥85 Sangat Baik · ≥70 Baik · ≥55 Cukup · ≥40 Kurang · <40 Sangat Kurang (PN-10).
5. Kegiatan khusus OPD tidak ikut dihitung ([keputusan 0004](0004-kegiatan-khusus-pemantauan.md)).

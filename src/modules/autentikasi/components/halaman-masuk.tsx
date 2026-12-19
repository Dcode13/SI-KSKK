import Image from "next/image";
import { CircleCheck } from "lucide-react";
import gambarKantor from "../../../../public/brand/kantor-bupati.webp";
import gambarLogo from "../../../../public/brand/logo-kskk.webp";
import gambarPimpinan from "../../../../public/brand/bupati-wabup.webp";
import { dataMasukCepat, type DataMasukCepat } from "../service";
import { FormMasuk } from "./form-masuk";
import { MasukCepat } from "./masuk-cepat";
import s from "./masuk.module.css";

export async function HalamanMasuk() {
  // Kotak masuk cepat hanya kemudahan: bila database tidak terjangkau, halaman masuk tetap tampil tanpanya.
  let masukCepat: DataMasukCepat | null = null;
  try {
    masukCepat = await dataMasukCepat();
  } catch (e) {
    console.error("Daftar masuk cepat gagal dimuat:", e);
  }
  return (
    <main className={s.masuk}>
      <section className={s.vis} aria-label="Tentang SI KSKK">
        <Image className={s.bg} src={gambarKantor} alt="" fill priority sizes="60vw" placeholder="blur" />
        <div className={s.ov} aria-hidden="true" />
        <div className={s.isi}>
          <div className={s.merek}>
            <Image src={gambarLogo} alt="" width={62} priority />
            <div>
              <b>SI <i>KSKK</i></b>
              <small>SISTEM INFORMASI KSKK</small>
            </div>
          </div>
          <div className={s.teks}>
            <p className={s.overline}>PEMERINTAH KABUPATEN GORONTALO UTARA</p>
            <h1 className={s.judul}>
              Kebijakan Strategi
              <br />
              <em>Kecepatan dan Ketepatan</em>
            </h1>
            <p className={s.desk}>
              Satu tempat bagi Tim Pengendali KSKK untuk memantau, memeriksa, menilai, dan mengendalikan kecepatan dan
              ketepatan perangkat daerah sepanjang siklus APBD.
            </p>
            <div className={s.angka}>
              <div><b>9</b><span>dimensi KSKK</span></div>
              <div><b>100 / 50 / 0</b><span>skor kecepatan dan ketepatan</span></div>
              <div><b>≥ 85</b><span>kategori Sangat Baik</span></div>
            </div>
            <div className={s.fitur}>
              {["Bukti per langkah", "Nilai dihitung otomatis", "Arahan terlacak sampai selesai"].map((t) => (
                <span key={t}><CircleCheck aria-hidden="true" />{t}</span>
              ))}
            </div>
          </div>
          <p className={s.tagline}>TIM PENGENDALI KSKK · KEPUTUSAN BUPATI NOMOR SK.104.V.2026</p>
        </div>
        <Image className={s.pimpinan} src={gambarPimpinan} alt="Bupati dan Wakil Bupati Gorontalo Utara" sizes="30vw" />
      </section>

      <section className={s.form}>
        <div className={s.wrap}>
          <header className={s.kepala}>
            <span>SELAMAT DATANG</span>
            <h2>Masuk SI KSKK</h2>
            <p>Sistem Informasi Pengendalian dan Monev KSKK</p>
          </header>
          <FormMasuk />
          <p className={s.catatan}>
            Akun dibuat dan diaktifkan oleh <b>Admin SI KSKK</b>. Lupa kata sandi? Hubungi Admin untuk reset.
            Menu yang tampil mengikuti peran akun Anda.
          </p>
          {masukCepat && <MasukCepat data={masukCepat} />}
          <p className={s.hak}>© 2026 Pemerintah Kabupaten Gorontalo Utara · SI KSKK</p>
        </div>
      </section>
    </main>
  );
}

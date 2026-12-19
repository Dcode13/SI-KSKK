import Image from "next/image";
import logo from "../../../public/brand/logo-kskk.webp";
import s from "./memuat-kskk.module.css";

// Kilau yang menyapu logo dipotong mengikuti bentuk perisai (kanal alfa gambar logo).
const topengLogo = { maskImage: `url(${logo.src})`, WebkitMaskImage: `url(${logo.src})` };

/**
 * Animasi memuat dengan logo KSKK: cincin berputar, cahaya berdenyut, kilau pada logo, dan bilah yang penuh
 * dalam 1 detik. Sesudah 1 detik logo memudar; bila belum selesai, yang tersisa bilah tipis di atas layar
 * (dan kerangka isi untuk area halaman). Semua diatur CSS, jadi berlaku juga sebelum JavaScript siap.
 * `layar` = menutup seluruh layar (dipakai lewat LayarMemuat); tanpa itu tampil di area isi.
 */
export function MemuatKskk({ pesan = "Memuat…", layar = false }: { pesan?: string; layar?: boolean }) {
  return (
    <>
      <div className={layar ? s.layar : s.sebaris} role="status" aria-live="polite">
        <div className={s.utama}>
          <div className={s.panggung} aria-hidden="true">
            <span className={s.cahaya} />
            <span className={s.cincin} />
            <span className={s.orbit} />
            <span className={s.logo}>
              <Image src={logo} alt="" width={84} />
              <span className={s.kilau} style={topengLogo} />
            </span>
          </div>
          <p className={s.merek} aria-hidden="true">SI <b>KSKK</b></p>
          <p className={s.pesan}>{pesan}</p>
          <span className={s.bilah} aria-hidden="true"><i /></span>
        </div>
        {!layar && (
          <div className={s.kerangka} aria-hidden="true">
            <span /><span /><span /><span />
          </div>
        )}
      </div>
      <span className={s.garisAtas} aria-hidden="true"><i /></span>
    </>
  );
}

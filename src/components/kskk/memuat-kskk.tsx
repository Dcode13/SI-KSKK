import Image from "next/image";
import logo from "../../../public/brand/logo-kskk.webp";
import s from "./memuat-kskk.module.css";

// Kilau yang menyapu logo dipotong mengikuti bentuk perisai (kanal alfa gambar logo).
const topengLogo = { maskImage: `url(${logo.src})`, WebkitMaskImage: `url(${logo.src})` };

/**
 * Animasi memuat dengan logo KSKK: cincin berputar, cahaya berdenyut, kilau pada logo, dan bilah gerak.
 * `layar` = menutup seluruh layar (dipakai lewat LayarMemuat); tanpa itu tampil di tengah area isi.
 * Bila pengguna memilih "kurangi gerakan", semua gerak berhenti (globals.css) dan yang tersisa logo diam.
 */
export function MemuatKskk({ pesan = "Memuat…", layar = false }: { pesan?: string; layar?: boolean }) {
  return (
    <div className={layar ? s.layar : s.sebaris} role="status" aria-live="polite">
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
  );
}

import { AKUN_UJI } from "../akun-uji";
import { masukCepatAction } from "../actions";
import s from "./masuk.module.css";

/** Hanya dirender di luar produksi (lihat HalamanMasuk). */
export function MasukCepat() {
  return (
    <div className={s.dev} aria-label="Masuk cepat, hanya mode pengembangan">
      <p>Mode pengembangan · Masuk cepat sebagai</p>
      <div>
        {AKUN_UJI.map((a) => (
          <form key={a.username} action={masukCepatAction}>
            <input type="hidden" name="username" value={a.username} />
            <button type="submit">{a.label}</button>
          </form>
        ))}
      </div>
    </div>
  );
}

import { masukCepatAction } from "../actions";
import type { DataMasukCepat } from "../service";
import s from "./masuk.module.css";

/**
 * Masuk tanpa kata sandi (keputusan 0013). Dirender hanya bila dataMasukCepat() tidak null:
 * selalu di pengembangan, dan di produksi bila MASUK_CEPAT=aktif. Tanpa JavaScript pun berfungsi.
 */
export function MasukCepat({ data }: { data: DataMasukCepat }) {
  return (
    <section className={`${s.cepat} ${data.produksi ? s.cepatDemo : ""}`} aria-label="Masuk cepat tanpa kata sandi">
      {data.produksi ? (
        <>
          <p className={s.cepatJudul}>Mode demo · Masuk cepat aktif</p>
          <p className={s.cepatAwas}>
            Siapa pun yang membuka halaman ini bisa masuk tanpa kata sandi. Matikan <code>MASUK_CEPAT</code> sebelum
            aplikasi dipakai sungguhan.
          </p>
        </>
      ) : (
        <p className={s.cepatJudul}>Mode pengembangan · Masuk cepat sebagai</p>
      )}

      {data.tim.map((k) => (
        <div key={k.judul} className={s.cepatGrup}>
          <span className={s.cepatLabel}>{k.judul}</span>
          <div className={s.cepatTombol}>
            {k.akun.map((a) => (
              <form key={a.username} action={masukCepatAction}>
                <input type="hidden" name="username" value={a.username} />
                <button type="submit">
                  {a.label}
                  {a.ket && <small>{a.ket}</small>}
                </button>
              </form>
            ))}
          </div>
        </div>
      ))}

      {data.opd.length > 0 && (
        <form action={masukCepatAction} className={s.cepatGrup}>
          <label className={s.cepatLabel} htmlFor="masuk-cepat-opd">Perangkat daerah</label>
          <div className={s.cepatPilih}>
            <select id="masuk-cepat-opd" name="username" required defaultValue="">
              <option value="" disabled>Pilih OPD dan perannya…</option>
              {data.opd.map((o, i) => (
                <optgroup key={`${i}-${o.nama}`} label={o.nama}>
                  {o.akun.map((a) => (
                    <option key={a.username} value={a.username}>{a.ket ? `${a.label} · ${a.ket}` : a.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button type="submit">Masuk</button>
          </div>
        </form>
      )}
    </section>
  );
}

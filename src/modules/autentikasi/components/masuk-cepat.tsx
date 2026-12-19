import { MemuatSaatKirim } from "@/components/kskk/layar-memuat";
import { masukCepatAction } from "../actions";
import type { DataMasukCepat } from "../service";
import s from "./masuk.module.css";

/**
 * Masuk tanpa kata sandi (keputusan 0013). Dirender hanya bila dataMasukCepat() tidak null:
 * selalu di pengembangan, dan di produksi bila MASUK_CEPAT=aktif. Tanpa JavaScript pun berfungsi.
 */
export function MasukCepat({ data }: { data: DataMasukCepat }) {
  return (
    <section className={s.cepat} aria-label="Masuk cepat tanpa kata sandi">
      <p className={s.cepatJudul}>{data.produksi ? "Mode demo" : "Mode pengembangan"} · Masuk cepat sebagai</p>

      {data.utama.length > 0 && (
        <div className={s.cepatTombol}>
          {data.utama.map((a) => (
            <form key={a.username} action={masukCepatAction}>
              <input type="hidden" name="username" value={a.username} />
              <button type="submit">{a.label}</button>
              <MemuatSaatKirim pesan={`Masuk sebagai ${a.label}…`} />
            </form>
          ))}
        </div>
      )}

      {data.lain.length > 0 && (
        <form action={masukCepatAction} className={s.cepatPilih}>
          <select name="username" required defaultValue="" aria-label="Akun lain untuk masuk cepat">
            <option value="" disabled>Akun lain…</option>
            {data.lain.map((k, i) => (
              <optgroup key={`${i}-${k.judul}`} label={k.judul}>
                {k.akun.map((a) => (
                  <option key={a.username} value={a.username}>{a.ket ? `${a.label} · ${a.ket}` : a.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <button type="submit">Masuk</button>
          <MemuatSaatKirim pesan="Masuk…" />
        </form>
      )}

      {data.produksi && (
        <p className={s.cepatAwas}>
          Tanpa kata sandi, untuk demo. Matikan <code>MASUK_CEPAT</code> sebelum dipakai sungguhan.
        </p>
      )}
    </section>
  );
}

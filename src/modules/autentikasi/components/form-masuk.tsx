"use client";

import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { LayarMemuat } from "@/components/kskk/layar-memuat";
import { masukAction } from "../actions";
import s from "./masuk.module.css";

export function FormMasuk() {
  const [status, aksi, sedang] = useActionState(masukAction, undefined);
  const [lihat, setLihat] = useState(false);
  const g = status?.galat ?? {};

  return (
    <form action={aksi} className={s.formulir} noValidate>
      {/* Action yang berhasil langsung mengalihkan ke /beranda. Layar penuh hanya 1 detik; sesudahnya
          bilah tipis di atas dan tombol "MEMERIKSA AKUN…" menandai proses masih berjalan. */}
      {sedang && <LayarMemuat pesan="Memeriksa akun…" />}
      {status?.pesan && (
        <div className={s.galat} role="alert">
          {status.pesan}
        </div>
      )}
      <label className={s.kolom}>
        <span>Email, NIP, atau username</span>
        <input
          name="pengenal"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Contoh: nama@gmail.com"
          defaultValue={status?.nilai?.pengenal}
          aria-invalid={g.pengenal ? true : undefined}
          aria-describedby={g.pengenal ? "galat-pengenal" : undefined}
          required
          autoFocus
        />
        {g.pengenal && <small id="galat-pengenal" className={s.kecil}>{g.pengenal}</small>}
      </label>
      <label className={s.kolom}>
        <span>Kata sandi</span>
        <div className={s.sandi}>
          <input
            name="sandi"
            type={lihat ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            aria-invalid={g.sandi ? true : undefined}
            aria-describedby={g.sandi ? "galat-sandi" : undefined}
            required
          />
          <button type="button" onClick={() => setLihat(!lihat)} aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
            {lihat ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {g.sandi && <small id="galat-sandi" className={s.kecil}>{g.sandi}</small>}
      </label>
      <button className={s.kirim} type="submit" disabled={sedang}>
        <span>{sedang ? "MEMERIKSA AKUN…" : "MASUK"}</span>
        <ArrowRight size={20} />
      </button>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import type { StatusForm } from "@/core/lib/form";
import { Button } from "@/core/ui";
import { aturAktifAction, resetSandiAction, ubahAkunAction } from "../actions";
import { KartuSandi } from "./kartu-sandi";
import { Kolom } from "./kolom";

const kotak = "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-garis p-4";

function Pesan({ s }: { s: StatusForm }) {
  if (!s?.pesan) return null;
  return <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>;
}

/** Kelola satu akun: tangguhkan/aktifkan, reset kata sandi, dan ubah data. */
export function KelolaAkun({ akun }: { akun: { id: string; nama: string; nip: string | null; email: string | null; jabatan: string | null; aktif: boolean } }) {
  const [sStatus, kirimStatus, sedangStatus] = useActionState(aturAktifAction, undefined);
  const [sSandi, kirimSandi, sedangSandi] = useActionState(resetSandiAction, undefined);
  const [sUbah, kirimUbah, sedangUbah] = useActionState(ubahAkunAction, undefined);
  const [tegas, setTegas] = useState<"tangguhkan" | "reset" | null>(null);
  const [nama, setNama] = useState(akun.nama);
  const [nip, setNip] = useState(akun.nip ?? "");
  const [email, setEmail] = useState(akun.email ?? "");
  const [jabatan, setJabatan] = useState(akun.jabatan ?? "");
  const g = sUbah?.galat ?? {};

  return (
    <div className="space-y-4">
      <form action={(f) => { setTegas(null); kirimStatus(f); }} className={kotak}>
        <input type="hidden" name="id" value={akun.id} />
        <input type="hidden" name="ke" value={akun.aktif ? "tangguh" : "aktif"} />
        {akun.aktif ? <ShieldCheck className="size-7 flex-none text-sukses" aria-hidden="true" /> : <ShieldOff className="size-7 flex-none text-bahaya" aria-hidden="true" />}
        <div className="min-w-0 flex-1 basis-60">
          <b className="text-sm text-judul">{akun.aktif ? "Akun aktif" : "Akun ditangguhkan"}</b>
          <p className="text-[13px] text-redup">
            {akun.aktif ? "Bila ditangguhkan, pengguna langsung keluar dan tidak bisa masuk. Isian dan dokumennya tetap ada." : "Pengguna tidak bisa masuk sampai akun diaktifkan lagi."}
          </p>
          <Pesan s={sStatus} />
        </div>
        {!akun.aktif ? (
          <Button key="aktif" type="submit" variant="utama" disabled={sedangStatus}>{sedangStatus ? "Memproses…" : "Aktifkan"}</Button>
        ) : tegas === "tangguhkan" ? (
          <span className="flex gap-2">
            <Button type="submit" variant="bahaya">Ya, tangguhkan</Button>
            <Button type="button" variant="hantu" onClick={() => setTegas(null)}>Batal</Button>
          </span>
        ) : (
          <Button key="minta" type="button" variant="bahaya" disabled={sedangStatus} onClick={() => setTegas("tangguhkan")}>{sedangStatus ? "Memproses…" : "Tangguhkan"}</Button>
        )}
      </form>

      {sSandi?.akun ? (
        <KartuSandi akun={sSandi.akun} judul="Kata sandi berhasil direset" />
      ) : (
        <form action={(f) => { setTegas(null); kirimSandi(f); }} className={kotak}>
          <input type="hidden" name="id" value={akun.id} />
          <KeyRound className="size-7 flex-none text-navy-7" aria-hidden="true" />
          <div className="min-w-0 flex-1 basis-60">
            <b className="text-sm text-judul">Reset kata sandi</b>
            <p className="text-[13px] text-redup">{akun.aktif ? "Untuk pengguna yang lupa kata sandi. Sistem membuat kata sandi sementara yang baru." : "Aktifkan akun dulu untuk mereset kata sandinya."}</p>
            <Pesan s={sSandi} />
          </div>
          {tegas === "reset" && akun.aktif ? (
            <span className="flex gap-2">
              <Button type="submit" variant="utama">Ya, reset</Button>
              <Button type="button" variant="hantu" onClick={() => setTegas(null)}>Batal</Button>
            </span>
          ) : (
            <Button key="minta" type="button" disabled={!akun.aktif || sedangSandi} onClick={() => setTegas("reset")}>{sedangSandi ? "Memproses…" : "Reset kata sandi"}</Button>
          )}
        </form>
      )}

      <form action={kirimUbah} className="space-y-4 rounded-xl border border-garis p-4" noValidate>
        <input type="hidden" name="id" value={akun.id} />
        <b className="text-sm text-judul">Ubah data</b>
        <Kolom name="nama" label="Nama lengkap" value={nama} onChange={(e) => setNama(e.target.value)} galat={g.nama} maxLength={120} autoComplete="off" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Kolom name="nip" label="NIP (boleh kosong)" value={nip} onChange={(e) => setNip(e.target.value)} galat={g.nip} inputMode="numeric" autoComplete="off" />
          <Kolom name="jabatan" label="Jabatan (boleh kosong)" value={jabatan} onChange={(e) => setJabatan(e.target.value)} galat={g.jabatan} maxLength={120} autoComplete="off" />
        </div>
        <Kolom name="email" label="Email (boleh kosong)" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} galat={g.email} bantu="Bila diisi, bisa dipakai untuk masuk. Dikosongkan = masuk dengan username atau NIP saja." maxLength={60} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={sedangUbah}>{sedangUbah ? "Menyimpan…" : "Simpan perubahan"}</Button>
          <Pesan s={sUbah} />
        </div>
      </form>
    </div>
  );
}

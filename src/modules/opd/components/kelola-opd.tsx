"use client";

import { useActionState, useState } from "react";
import { Power, PowerOff, Trash2 } from "lucide-react";
import type { StatusForm } from "@/core/lib/form";
import { Button, Input, Label } from "@/core/ui";
import { statusOpdAction, ubahOpdAction } from "../actions";

function Pesan({ s }: { s: StatusForm }) {
  if (!s?.pesan) return null;
  return <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>;
}

/** Tombol yang meminta penegasan sebelum dijalankan. */
function Tegas({ ke, label, tegas, sedang, variant }: { ke: string; label: string; tegas: string; sedang: boolean; variant: "garis" | "bahaya" }) {
  const [siap, setSiap] = useState(false);
  if (!siap) return <Button type="button" variant={variant} disabled={sedang} onClick={() => setSiap(true)}>{label}</Button>;
  return (
    <span className="flex flex-wrap gap-2">
      <input type="hidden" name="ke" value={ke} />
      <Button type="submit" variant="bahaya" disabled={sedang}>{sedang ? "Memproses…" : tegas}</Button>
      <Button type="button" variant="hantu" onClick={() => setSiap(false)}>Batal</Button>
    </span>
  );
}

export function KelolaOpd({ opd }: { opd: { id: string; nama: string; singkatan: string | null; kode: string; aktif: boolean; akun: number; isian: number } }) {
  const [sUbah, kirimUbah, sedangUbah] = useActionState(ubahOpdAction, undefined);
  const [sStatus, kirimStatus, sedangStatus] = useActionState(statusOpdAction, undefined);
  const [v, setV] = useState({ nama: opd.nama, singkatan: opd.singkatan ?? "", kode: opd.kode });
  const g = sUbah?.galat ?? {};
  const kolom = [
    { k: "nama", label: "Nama lengkap", maks: 150, bantu: undefined },
    { k: "singkatan", label: "Singkatan (boleh kosong)", maks: 40, bantu: undefined },
    { k: "kode", label: "Kode", maks: 30, bantu: "Dipakai untuk usulan username akun baru, mis. operator.dishub. Username yang sudah ada tidak berubah." },
  ] as const;
  return (
    <div className="space-y-4">
      <form action={kirimUbah} onReset={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-garis p-4" noValidate>
        <input type="hidden" name="id" value={opd.id} />
        {kolom.map((c) => (
          <div key={c.k}>
            <Label htmlFor={`opd-${c.k}`}>{c.label}</Label>
            <Input id={`opd-${c.k}`} name={c.k} value={v[c.k]} maxLength={c.maks} onChange={(e) => setV({ ...v, [c.k]: e.target.value })} aria-invalid={g[c.k] ? true : undefined} autoComplete="off" />
            {(g[c.k] || c.bantu) && <p className={`mt-1 text-[13px] ${g[c.k] ? "font-bold text-bahaya" : "text-redup"}`}>{g[c.k] ?? c.bantu}</p>}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3"><Button type="submit" variant="utama" disabled={sedangUbah}>{sedangUbah ? "Menyimpan…" : "Simpan perubahan"}</Button><Pesan s={sUbah} /></div>
      </form>

      <form action={kirimStatus} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-garis p-4">
        <input type="hidden" name="id" value={opd.id} />
        {opd.aktif ? <Power className="size-6 flex-none text-sukses" aria-hidden="true" /> : <PowerOff className="size-6 flex-none text-bahaya" aria-hidden="true" />}
        <div className="min-w-0 flex-1 basis-60">
          <b className="text-sm text-judul">{opd.aktif ? "Aktif" : "Nonaktif"}</b>
          <p className="text-[13px] text-redup">
            {opd.aktif
              ? `Bila dinonaktifkan, OPD ini hilang dari rekap dan semua pilihan${opd.akun ? `, dan ${opd.akun} akunnya tidak bisa masuk sebagai OPD ini` : ""}. Isian dan nilainya tetap tersimpan.`
              : "Aktifkan untuk mengembalikan OPD ini beserta akun, isian, dan nilainya."}
          </p>
        </div>
        {opd.aktif
          ? <Tegas key="non" ke="nonaktif" label="Nonaktifkan" tegas="Ya, nonaktifkan" sedang={sedangStatus} variant="bahaya" />
          : <Button type="submit" name="ke" value="aktif" variant="utama" disabled={sedangStatus}>{sedangStatus ? "Memproses…" : "Aktifkan lagi"}</Button>}
        <div className="w-full"><Pesan s={sStatus} /></div>
      </form>

      {opd.akun === 0 && opd.isian === 0 && (
        <form action={kirimStatus} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-garis p-4">
          <input type="hidden" name="id" value={opd.id} />
          <Trash2 className="size-6 flex-none text-redup" aria-hidden="true" />
          <p className="min-w-0 flex-1 basis-60 text-[13px] text-redup"><b className="text-sm text-judul">Hapus</b><br />Untuk OPD yang salah ditambahkan. Ditolak bila sudah pernah dipakai.</p>
          <Tegas ke="hapus" label="Hapus" tegas="Ya, hapus permanen" sedang={sedangStatus} variant="garis" />
        </form>
      )}
    </div>
  );
}

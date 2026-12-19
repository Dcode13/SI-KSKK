"use client";

import { useActionState, useState } from "react";
import { Button, Label } from "@/core/ui";
import { tindakRekomendasiAction } from "../actions";
import { ATURAN, CATATAN_MIN, type AksiRekomendasi } from "../aturan";
import { Lampiran } from "./lampiran";

/** Disposisi Sekda, keputusan Bupati, atau hasil kajian Koordinator. Pilihannya mengikuti tabel ATURAN. */
export function FormTindakRekomendasi({ id, versi, aksi, judul }: { id: string; versi: number; aksi: readonly AksiRekomendasi[]; judul: string }) {
  const [s, kirim, sedang] = useActionState(tindakRekomendasiAction, undefined);
  const [pilih, setPilih] = useState<AksiRekomendasi | null>(aksi.length === 1 ? aksi[0]! : null);
  const [catatan, setCatatan] = useState("");
  const a = pilih ? ATURAN[pilih] : null;
  const kurang = a?.wajibCatatan && catatan.trim().length < CATATAN_MIN;
  if (s?.berhasil) return <p role="status" className="rounded-xl bg-sukses-1 px-4 py-3 text-sm font-bold text-sukses">{s.pesan}</p>;
  return (
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-garis bg-cekung p-4" noValidate>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="versi" value={versi} />
      <fieldset>
        <legend className="mb-2 text-base font-bold text-judul">{judul}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {aksi.map((x) => (
            <label key={x} className={`flex cursor-pointer gap-3 rounded-xl border bg-panel p-3 ${pilih === x ? "border-navy-7 ring-2 ring-[#3b82f633]" : "border-garis-kuat"}`}>
              <input type="radio" name="aksi" value={x} checked={pilih === x} onChange={() => setPilih(x)} className="mt-1" />
              <span><b className="block text-sm text-judul">{ATURAN[x].label}</b><span className="text-[13px] text-redup">{ATURAN[x].isi}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {a && (
        <>
          <div>
            <Label htmlFor="tindak-catatan">Catatan {a.wajibCatatan ? `(wajib, minimal ${CATATAN_MIN} karakter)` : "(boleh kosong)"}</Label>
            <textarea id="tindak-catatan" name="catatan" rows={3} maxLength={5000} value={catatan} onChange={(e) => setCatatan(e.target.value)} className="w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617]" />
            {s?.galat?.catatan && <p className="mt-1 text-[13px] font-bold text-bahaya">{s.galat.catatan}</p>}
          </div>
          <Lampiran galat={s?.galat?.berkas} />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant={pilih === "tolak" || pilih === "arsip" || pilih === "tarik" ? "bahaya" : "utama"} disabled={sedang || kurang}>{sedang ? "Menyimpan…" : a.label}</Button>
            <span className="text-[13px] text-redup">{kurang ? "Tulis catatannya dulu." : "Keputusan tercatat atas nama Anda dan tidak bisa dihapus."}</span>
          </div>
        </>
      )}
      {(s?.pesan || s?.galat?.aksi) && <p role="alert" className="text-[13px] font-semibold text-bahaya">{s.pesan ?? s.galat?.aksi}</p>}
    </form>
  );
}

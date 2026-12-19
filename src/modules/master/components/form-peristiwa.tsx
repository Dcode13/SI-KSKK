"use client";

import { useActionState } from "react";
import { Button, Input } from "@/core/ui";
import { catatPeristiwaAction } from "../actions";

/** Formulir menambah satu tanggal untuk satu peristiwa kabupaten. */
export function FormPeristiwa({ kunci, label }: { kunci: string; label: string }) {
  const [status, aksi, sedang] = useActionState(catatPeristiwaAction, undefined);
  return (
    <form action={aksi} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="kunci" value={kunci} />
      <div>
        <label className="mb-1 block text-[12px] text-redup" htmlFor={`tgl-${kunci}`}>Tanggal</label>
        <Input id={`tgl-${kunci}`} name="tanggal" type="date" required className="min-h-9 w-44 py-1 text-sm" aria-label={`Tanggal ${label}`} />
      </div>
      <div className="min-w-[12rem] flex-1">
        <label className="mb-1 block text-[12px] text-redup" htmlFor={`cat-${kunci}`}>Catatan (opsional)</label>
        <Input id={`cat-${kunci}`} name="catatan" placeholder="mis. dasar Keppres/SK pelantikan" className="min-h-9 py-1 text-sm" />
      </div>
      <Button type="submit" size="kecil" variant="utama" disabled={sedang}>{sedang ? "Menyimpan…" : "Catat tanggal"}</Button>
      {status?.pesan && (
        <p role={status.berhasil ? "status" : "alert"} className={`w-full text-[13px] font-semibold ${status.berhasil ? "text-sukses" : "text-bahaya"}`}>{status.pesan}</p>
      )}
    </form>
  );
}

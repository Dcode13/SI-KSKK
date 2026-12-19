"use client";

import { useRef } from "react";
import { MemuatSaatKirim } from "@/components/kskk/layar-memuat";

/** Pilihan peran aktif; berganti langsung saat dipilih (formulir dikirim otomatis). */
export function PemilihPeran({
  aksi,
  pilihan,
  aktif,
}: {
  aksi: (form: FormData) => Promise<void>;
  pilihan: { nilai: string; label: string }[];
  aktif: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  if (pilihan.length < 2) return null;
  return (
    <form ref={ref} action={aksi} className="flex items-center gap-2">
      <label htmlFor="peran-aktif" className="text-[13px] text-redup">Peran</label>
      <select
        key={aktif}
        id="peran-aktif"
        name="peran"
        defaultValue={aktif}
        onChange={() => ref.current?.requestSubmit()}
        className="min-h-10 rounded-md border border-garis-kuat bg-panel px-2 text-sm"
      >
        {pilihan.map((p) => (
          <option key={p.nilai} value={p.nilai}>{p.label}</option>
        ))}
      </select>
      <MemuatSaatKirim pesan="Mengganti peran…" />
    </form>
  );
}

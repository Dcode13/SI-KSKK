"use client";

import { useRef } from "react";
import { MemuatSaatKirim } from "@/components/kskk/layar-memuat";

/**
 * Pilihan peran aktif; berganti langsung saat dipilih (formulir dikirim otomatis).
 * `gelap` = tampilan untuk laci menu di ponsel (label di atas, selebar laci).
 */
export function PemilihPeran({
  aksi,
  pilihan,
  aktif,
  id = "peran-aktif",
  gelap = false,
}: {
  aksi: (form: FormData) => Promise<void>;
  pilihan: { nilai: string; label: string }[];
  aktif: string;
  id?: string;
  gelap?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  if (pilihan.length < 2) return null;
  return (
    <form ref={ref} action={aksi} className={gelap ? "grid gap-1.5" : "flex items-center gap-2"}>
      <label htmlFor={id} className={gelap ? "text-xs font-semibold text-[#8ba1b8]" : "text-[13px] text-redup"}>
        {gelap ? "Ganti peran" : "Peran"}
      </label>
      <select
        key={aktif}
        id={id}
        name="peran"
        defaultValue={aktif}
        onChange={() => ref.current?.requestSubmit()}
        className={
          gelap
            ? "min-h-11 w-full rounded-lg border border-[#304761] bg-[#17375a] px-3 text-[15px] font-semibold text-white"
            : "min-h-10 rounded-md border border-garis-kuat bg-panel px-2 text-sm"
        }
      >
        {pilihan.map((p) => (
          <option key={p.nilai} value={p.nilai}>{p.label}</option>
        ))}
      </select>
      <MemuatSaatKirim pesan="Mengganti peran…" />
    </form>
  );
}

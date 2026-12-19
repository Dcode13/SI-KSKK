"use client";

import { useActionState, useState } from "react";
import type { StatusForm } from "@/core/lib/form";
import { Button } from "@/core/ui";

/**
 * Tombol yang menjalankan satu Server Action dengan satu nilai tersembunyi.
 * Bila `konfirmasi` diisi, klik pertama hanya meminta penegasan (tanpa dialog peramban).
 */
export function TombolAksi({
  aksi,
  nama,
  nilai,
  label,
  konfirmasi,
  variant = "garis",
}: {
  aksi: (s: StatusForm, f: FormData) => Promise<StatusForm>;
  nama: string;
  nilai: string;
  label: string;
  konfirmasi?: string;
  variant?: "utama" | "garis" | "bahaya";
}) {
  const [status, jalankan, sedang] = useActionState(aksi, undefined);
  const [siap, setSiap] = useState(false);
  const perluTegas = Boolean(konfirmasi) && !siap;

  return (
    <form
      action={jalankan}
      onSubmit={(e) => {
        if (perluTegas) {
          e.preventDefault();
          setSiap(true);
        }
      }}
      className="inline-flex flex-col items-start gap-1"
    >
      <input type="hidden" name={nama} value={nilai} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="kecil" variant={siap ? (variant === "garis" ? "utama" : variant) : variant} disabled={sedang}>
          {sedang ? "Memproses…" : siap ? konfirmasi : label}
        </Button>
        {siap && !sedang && (
          <Button type="button" size="kecil" variant="hantu" onClick={() => setSiap(false)}>
            Batal
          </Button>
        )}
      </div>
      {status?.pesan && (
        <p role={status.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${status.berhasil ? "text-sukses" : "text-bahaya"}`}>
          {status.pesan}
        </p>
      )}
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { Button, Input, Label } from "@/core/ui";
import { buatPeriodeAction } from "../actions";

export function FormPeriode({ usulan }: { usulan: number }) {
  const [status, aksi, sedang] = useActionState(buatPeriodeAction, undefined);
  const galat = status?.galat?.tahun;
  return (
    <form action={aksi} className="flex flex-wrap items-end gap-3" noValidate>
      <div className="w-40">
        <Label htmlFor="tahun">Tahun kerja</Label>
        <Input id="tahun" name="tahun" type="number" min={2020} max={2100} defaultValue={status?.nilai?.tahun ?? usulan} aria-invalid={galat ? true : undefined} />
      </div>
      <Button type="submit" variant="utama" disabled={sedang}>{sedang ? "Menyimpan…" : "Buat periode"}</Button>
      {(galat || status?.pesan) && (
        <p role={status?.berhasil ? "status" : "alert"} className={`w-full text-[13px] font-semibold ${status?.berhasil ? "text-sukses" : "text-bahaya"}`}>
          {galat ?? status?.pesan}
        </p>
      )}
    </form>
  );
}

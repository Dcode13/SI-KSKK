"use client";

import { useActionState } from "react";
import { Button, Input, Label } from "@/core/ui";
import { imporKatalogAction } from "../actions";

export function FormImporKatalog() {
  const [status, aksi, sedang] = useActionState(imporKatalogAction, undefined);
  const g = status?.galat ?? {};
  const n = status?.nilai ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      {status?.pesan && <p role="alert" className="rounded-md bg-bahaya-1 px-4 py-3 text-sm font-semibold text-bahaya">{status.pesan}</p>}
      <div>
        <Label htmlFor="berkas">Berkas Instrumen Monev KSKK (.xlsx)</Label>
        <Input id="berkas" name="berkas" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required aria-invalid={g.berkas ? true : undefined} aria-describedby="ket-berkas" />
        <p id="ket-berkas" className={`mt-1 text-[13px] ${g.berkas ? "font-bold text-bahaya" : "text-redup"}`}>
          {g.berkas ?? 'Sheet dimensi harus bernama "Dim.1 …" sampai "Dim.9 …", sesuai format Instrumen. Maksimal 5 MB.'}
        </p>
      </div>
      <div>
        <Label htmlFor="nama">Nama versi</Label>
        <Input id="nama" name="nama" defaultValue={n.nama} placeholder="Instrumen Monev KSKK 2026" required aria-invalid={g.nama ? true : undefined} />
        {g.nama && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.nama}</p>}
      </div>
      <div>
        <Label htmlFor="dasarHukum">Dasar hukum (opsional)</Label>
        <Input id="dasarHukum" name="dasarHukum" defaultValue={n.dasarHukum} placeholder="Peraturan Bupati Gorontalo Utara Nomor … Tahun 2026 tentang KSKK" />
      </div>
      <Button type="submit" variant="utama" disabled={sedang}>{sedang ? "Membaca berkas…" : "Impor sebagai draf"}</Button>
      <p className="text-[13px] text-redup">Hasil impor tersimpan sebagai <b>draf</b>. Periksa langkah dan batas waktunya, lalu tetapkan sebagai katalog berlaku.</p>
    </form>
  );
}

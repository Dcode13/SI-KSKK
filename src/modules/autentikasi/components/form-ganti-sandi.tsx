"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Input, Label } from "@/core/ui";
import { gantiSandiAction } from "../actions";

export function FormGantiSandi({ wajib }: { wajib: boolean }) {
  const [status, aksi, sedang] = useActionState(gantiSandiAction, undefined);
  const g = status?.galat ?? {};
  const kolom = [
    { name: "sandiLama", label: "Kata sandi saat ini", auto: "current-password" },
    { name: "sandiBaru", label: "Kata sandi baru (minimal 10 karakter)", auto: "new-password" },
    { name: "konfirmasi", label: "Ulangi kata sandi baru", auto: "new-password" },
  ] as const;

  if (status?.berhasil) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-md bg-sukses-1 px-4 py-3 text-sm font-semibold text-sukses">{status.pesan}</p>
        <Button asChild variant="utama"><Link href="/beranda">{wajib ? "Lanjut ke beranda" : "Kembali ke beranda"}</Link></Button>
      </div>
    );
  }

  return (
    <form action={aksi} className="space-y-4" noValidate>
      {kolom.map((k) => (
        <div key={k.name}>
          <Label htmlFor={k.name}>{k.label}</Label>
          <Input
            id={k.name}
            name={k.name}
            type="password"
            autoComplete={k.auto}
            required
            aria-invalid={g[k.name] ? true : undefined}
            aria-describedby={g[k.name] ? `galat-${k.name}` : undefined}
          />
          {g[k.name] && <p id={`galat-${k.name}`} className="mt-1 text-[13px] font-bold text-bahaya">{g[k.name]}</p>}
        </div>
      ))}
      <Button type="submit" variant="utama" disabled={sedang}>{sedang ? "Menyimpan…" : "Simpan kata sandi baru"}</Button>
    </form>
  );
}

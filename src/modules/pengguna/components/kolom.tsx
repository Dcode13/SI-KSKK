"use client";

import type * as React from "react";
import { Input, Label } from "@/core/ui";

/** Label, kotak isian, petunjuk, dan pesan galat satu kolom. */
export function Kolom({ name, label, galat, bantu, ...props }: React.ComponentProps<"input"> & { name: string; label: string; galat?: string; bantu?: string }) {
  const id = `akun-${name}`;
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} aria-invalid={galat ? true : undefined} aria-describedby={galat || bantu ? `${id}-ket` : undefined} {...props} />
      {(galat || bantu) && <p id={`${id}-ket`} className={`mt-1 text-[13px] ${galat ? "font-bold text-bahaya" : "text-redup"}`}>{galat ?? bantu}</p>}
    </div>
  );
}

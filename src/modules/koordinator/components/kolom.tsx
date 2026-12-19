"use client";

import type { ReactNode } from "react";
import { Label } from "@/core/ui";

export const KELAS_ISIAN = "min-h-11 w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617] aria-invalid:border-bahaya";

/** Label, isian, petunjuk, dan pesan galat satu kolom. */
export function Kolom({ id, label, galat, bantu, children }: { id: string; label: string; galat?: string; bantu?: string; children: ReactNode }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {(galat || bantu) && <p id={`${id}-ket`} className={`mt-1 text-[13px] ${galat ? "font-bold text-bahaya" : "text-redup"}`}>{galat ?? bantu}</p>}
    </div>
  );
}

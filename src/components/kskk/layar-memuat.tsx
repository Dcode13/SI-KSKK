"use client";

import { createPortal, useFormStatus } from "react-dom";
import { MemuatKskk } from "./memuat-kskk";

/**
 * Layar penuh "memuat" dengan logo KSKK, paling lama 1 detik; sesudahnya tinggal bilah tipis di atas
 * layar sampai selesai. Dipasang langsung di <body> supaya selalu di atas semua lapisan (sidebar,
 * header lengket, laci menu), dari mana pun komponen ini dirender.
 */
export function LayarMemuat({ pesan }: { pesan: string }) {
  return createPortal(<MemuatKskk pesan={pesan} layar />, document.body);
}

/** Taruh di dalam <form>: layar memuat tampil selama formulir itu dikirim (masuk, keluar, ganti peran). */
export function MemuatSaatKirim({ pesan }: { pesan: string }) {
  const { pending } = useFormStatus();
  return pending ? <LayarMemuat pesan={pesan} /> : null;
}

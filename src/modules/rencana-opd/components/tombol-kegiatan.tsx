"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { ajukanKegiatanAction, hapusKegiatanAction } from "../actions";
import { Pesan } from "./pesan";

const AKSI = { ajukan: ajukanKegiatanAction, hapus: hapusKegiatanAction };

/** Ajukan atau hapus kegiatan khusus; hapus meminta penegasan dulu. */
export function TombolKegiatan({ aksi, opdId, id, label }: { aksi: keyof typeof AKSI; opdId: string; id: string; label: string }) {
  const [s, jalankan, sedang] = useActionState(AKSI[aksi], undefined);
  const [siap, setSiap] = useState(aksi !== "hapus");
  return (
    <form
      action={jalankan}
      onSubmit={(e) => {
        if (!siap) {
          e.preventDefault();
          setSiap(true);
        }
      }}
      className="inline-flex flex-col items-start gap-1"
    >
      <input type="hidden" name="opdId" value={opdId} />
      <input type="hidden" name="id" value={id} />
      <Button type="submit" size="kecil" variant={aksi === "hapus" ? (siap ? "bahaya" : "hantu") : "utama"} disabled={sedang}>
        {sedang ? "Memproses…" : aksi === "hapus" && siap ? "Ya, hapus" : label}
      </Button>
      <Pesan s={s} />
    </form>
  );
}

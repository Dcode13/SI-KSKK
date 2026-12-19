"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { putuskanKegiatanAction } from "../actions";
import { Pesan } from "./pesan";

/** Keputusan Sekretariat atas satu kegiatan khusus: sahkan, atau kembalikan dengan catatan. */
export function FormPutusan({ id }: { id: string }) {
  const [s, kirim, sedang] = useActionState(putuskanKegiatanAction, undefined);
  const [catatan, setCatatan] = useState("");
  if (s?.berhasil) return <Pesan s={s} />;
  return (
    <form action={kirim} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <textarea
        name="catatan"
        rows={2}
        maxLength={2000}
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
        aria-label="Catatan untuk OPD"
        placeholder="Catatan (wajib bila dikembalikan), mis. batas terlalu longgar, target belum terukur"
        className="w-full rounded-md border border-garis-kuat bg-panel px-2 py-1.5 text-sm"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" name="keputusan" value="sahkan" size="kecil" variant="utama" disabled={sedang}>Sahkan</Button>
        <Button type="submit" name="keputusan" value="kembalikan" size="kecil" variant="bahaya" disabled={sedang || catatan.trim().length < 10}>Kembalikan ke OPD</Button>
        <Pesan s={s} />
      </div>
    </form>
  );
}

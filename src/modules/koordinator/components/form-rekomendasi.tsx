"use client";

import { useActionState, useState } from "react";
import type { StatusForm } from "@/core/lib/form";
import { Button } from "@/core/ui";
import { catatRekomendasiAction } from "../actions";
import { KELAS_ISIAN, Kolom } from "./kolom";

/** Catat rekomendasi untuk satu langkah (KO-02). Tersimpan sebagai riwayat, jadi tidak ada tombol ubah atau hapus. */
export function FormRekomendasi({ opdId, kunci }: { opdId: string; kunci: string }) {
  const [isi, setIsi] = useState("");
  const [s, kirim, sedang] = useActionState(async (p: StatusForm, f: FormData) => {
    const r = await catatRekomendasiAction(p, f);
    if (r?.berhasil) setIsi("");
    return r;
  }, undefined);
  return (
    <form action={kirim} className="mt-4 space-y-2">
      <input type="hidden" name="opdId" value={opdId} />
      <input type="hidden" name="kunci" value={kunci} />
      <Kolom id="rekomendasi-isi" label="Tulis rekomendasi" galat={s?.galat?.isi} bantu="Terlihat oleh OPD ini, Sekretariat, dan Sekretaris Tim. Tidak bisa diubah setelah disimpan.">
        <textarea id="rekomendasi-isi" name="isi" rows={3} maxLength={2000} value={isi} onChange={(e) => setIsi(e.target.value)} className={KELAS_ISIAN} aria-describedby="rekomendasi-isi-ket" />
      </Kolom>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="utama" disabled={sedang || isi.trim().length < 10}>{sedang ? "Menyimpan…" : "Simpan rekomendasi"}</Button>
        {s?.pesan && <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>}
      </div>
    </form>
  );
}

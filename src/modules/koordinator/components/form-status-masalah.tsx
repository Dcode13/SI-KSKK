"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { ubahStatusMasalahAction } from "../actions";
import type { StatusMasalah } from "../aturan";
import { KELAS_ISIAN, Kolom } from "./kolom";

const LANGKAH: Record<StatusMasalah, { ke: StatusMasalah; tombol: string; label: string | null; bantu: string }> = {
  terbuka: { ke: "dalam_penanganan", tombol: "Mulai tangani", label: null, bantu: "Masalah pindah ke Dalam penanganan." },
  dalam_penanganan: { ke: "selesai", tombol: "Tandai selesai", label: "Hasil penyelesaian", bantu: "Apa yang sudah dilakukan dan hasilnya (minimal 10 karakter)." },
  selesai: { ke: "dalam_penanganan", tombol: "Buka lagi", label: "Alasan membuka lagi", bantu: "Minimal 10 karakter." },
};

/** Memindahkan status masalah: terbuka → dalam penanganan → selesai (atau dibuka lagi). */
export function FormStatusMasalah({ id, status, rencanaLengkap }: { id: string; status: StatusMasalah; rencanaLengkap: boolean }) {
  const [s, kirim, sedang] = useActionState(ubahStatusMasalahAction, undefined);
  const [catatan, setCatatan] = useState("");
  const l = LANGKAH[status];
  const kurangRencana = status === "terbuka" && !rencanaLengkap;
  return (
    <form action={(f) => { setCatatan(""); kirim(f); }} className="space-y-3 rounded-xl border border-garis bg-cekung p-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="ke" value={l.ke} />
      {l.label && (
        <Kolom id="status-catatan" label={l.label} galat={s?.galat?.catatan} bantu={l.bantu}>
          <textarea id="status-catatan" name="catatan" rows={2} maxLength={2000} value={catatan} onChange={(e) => setCatatan(e.target.value)} className={KELAS_ISIAN} />
        </Kolom>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={status === "selesai" ? "garis" : "utama"} disabled={sedang || kurangRencana || (l.label !== null && catatan.trim().length < 10)}>{sedang ? "Memproses…" : l.tombol}</Button>
        <p className="text-[13px] text-redup">{kurangRencana ? "Isi dan simpan dulu tindak lanjut, penanggung jawab, dan tenggat di bawah." : l.label ? "" : l.bantu}</p>
        {s?.pesan && <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>}
      </div>
    </form>
  );
}

"use client";

import { useActionState, useId, useState } from "react";
import { Button, Input } from "@/core/ui";
import { ubahTahunPeriodeAction } from "../actions";

/**
 * Memindah periode ke tahun lain beserta seluruh datanya. Tertutup sampai tombol "Ubah tahun"
 * diklik, lalu meminta tahun baru dan penegasan sebelum dikirim.
 */
export function FormUbahTahun({ tahun, usulan }: { tahun: number; usulan: number }) {
  const [status, aksi, sedang] = useActionState(ubahTahunPeriodeAction, undefined);
  const [buka, setBuka] = useState(false);
  const [baru, setBaru] = useState(String(usulan));
  const id = useId();
  const galat = status?.galat?.tahunBaru;

  if (!buka) {
    return (
      <Button type="button" size="kecil" variant="garis" onClick={() => setBuka(true)}>
        Ubah tahun
      </Button>
    );
  }

  return (
    <form action={aksi} className="flex max-w-sm flex-col items-start gap-2 rounded-md border border-garis bg-cekung p-3" noValidate>
      <input type="hidden" name="tahun" value={tahun} />
      <label htmlFor={id} className="text-[13px] font-semibold">Pindahkan periode {tahun} ke tahun</label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          name="tahunBaru"
          type="number"
          min={2020}
          max={2100}
          className="w-28"
          value={baru}
          onChange={(e) => setBaru(e.target.value)}
          aria-invalid={galat ? true : undefined}
        />
        <Button type="submit" size="kecil" variant="utama" disabled={sedang || baru === String(tahun)}>
          {sedang ? "Memproses…" : `Ya, jadikan ${baru || "…"}`}
        </Button>
        {!sedang && (
          <Button type="button" size="kecil" variant="hantu" onClick={() => setBuka(false)}>
            Batal
          </Button>
        )}
      </div>
      <p className="text-[12px] text-redup">
        Semua isian, kegiatan khusus, rincian, rekomendasi, dan arahan periode ini ikut pindah. Batas langkah Instrumen dihitung ulang
        terhadap tahun baru; tanggal yang sudah diisi tidak berubah.
      </p>
      {(galat || status?.pesan) && (
        <p role={status?.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${status?.berhasil ? "text-sukses" : "text-bahaya"}`}>
          {galat ?? status?.pesan}
        </p>
      )}
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { Button } from "@/core/ui";
import { simpanKegiatanAction } from "../actions";
import { Pesan } from "./pesan";

export interface KegiatanAwal {
  id: string;
  dimensiNo: number;
  kode: string | null;
  langkah: string;
  variabel: string | null;
  sumberBukti: string | null;
  batas: string;
  targetKetepatan: string;
}

const kelas = "min-h-10 w-full rounded-md border border-garis-kuat bg-panel px-2 text-sm";

/** Tambah atau ubah kegiatan khusus OPD (program teknis yang tidak ada di Instrumen). */
export function FormKegiatan({ opdId, dimensi, dimensiAwal, awal }: { opdId: string; dimensi: { no: number; nama: string }[]; dimensiAwal?: number; awal?: KegiatanAwal }) {
  const [s, kirim, sedang] = useActionState(simpanKegiatanAction, undefined);
  return (
    <form action={kirim} className="grid gap-3 text-sm sm:grid-cols-2">
      <input type="hidden" name="opdId" value={opdId} />
      <input type="hidden" name="id" value={awal?.id ?? ""} />
      <label className="flex flex-col gap-1">
        <span className="text-[13px] text-redup">Dimensi</span>
        <select name="dimensiNo" required defaultValue={awal?.dimensiNo ?? dimensiAwal ?? ""} className={kelas}>
          <option value="" disabled>Pilih dimensi…</option>
          {dimensi.map((d) => <option key={d.no} value={d.no}>{d.no}. {d.nama}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[13px] text-redup">Kode di rencana aksi OPD (opsional)</span>
        <input name="kode" defaultValue={awal?.kode ?? ""} placeholder="mis. 1.2.3" maxLength={20} className={kelas} />
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="text-[13px] text-redup">Nama kegiatan</span>
        <input name="langkah" required minLength={5} maxLength={300} defaultValue={awal?.langkah ?? ""} placeholder="mis. Memvalidasi dan menganalisis data NBM, PPH, FSVA" className={kelas} />
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="text-[13px] text-redup">Variabel / sub indikator (opsional)</span>
        <input name="variabel" maxLength={500} defaultValue={awal?.variabel ?? ""} className={kelas} />
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="text-[13px] text-redup">Sumber bukti, pisahkan dengan titik koma ( ; )</span>
        <input name="sumberBukti" maxLength={500} defaultValue={awal?.sumberBukti ?? ""} placeholder="mis. Berita acara validasi; kertas kerja" className={kelas} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[13px] text-redup">Batas waktu (dipakai menilai kecepatan)</span>
        <input name="batas" type="date" required defaultValue={awal?.batas ?? ""} className={kelas} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[13px] text-redup">Target ketepatan</span>
        <input name="targetKetepatan" required minLength={3} maxLength={500} defaultValue={awal?.targetKetepatan ?? ""} placeholder="mis. Tidak ada data belum terverifikasi" className={kelas} />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" variant="utama" disabled={sedang}>{sedang ? "Menyimpan…" : awal ? "Simpan perubahan" : "Simpan sebagai draf"}</Button>
        <Pesan s={s} />
      </div>
    </form>
  );
}

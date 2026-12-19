"use client";

import { useActionState, useState } from "react";
import { Button, Label } from "@/core/ui";
import { tindakArahanAction } from "../arahan-actions";
import { ATURAN_ARAHAN, type AksiArahan } from "../arahan-aturan";
import { CATATAN_MIN } from "../aturan";
import { Lampiran } from "./lampiran";

const kelas = "w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617]";

/** Laporan penerima, atau pemeriksaan laporan oleh Sekda. */
export function FormTindakArahan({ id, versi, aksi, judul, hariIni }: { id: string; versi: number; aksi: readonly AksiArahan[]; judul: string; hariIni: string }) {
  const [s, kirim, sedang] = useActionState(tindakArahanAction, undefined);
  const [pilih, setPilih] = useState<AksiArahan | null>(aksi.length === 1 ? aksi[0]! : null);
  const [catatan, setCatatan] = useState("");
  const a = pilih ? ATURAN_ARAHAN[pilih] : null;
  const kurang = a?.wajibCatatan && catatan.trim().length < CATATAN_MIN;
  const g = s?.galat ?? {};
  if (s?.berhasil) return <p role="status" className="rounded-xl bg-sukses-1 px-4 py-3 text-sm font-bold text-sukses">{s.pesan}</p>;
  return (
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-garis bg-cekung p-4" noValidate>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="versi" value={versi} />
      <fieldset>
        <legend className="mb-2 text-base font-bold text-judul">{judul}</legend>
        {aksi.length === 1 && a ? (
          <><input type="hidden" name="aksi" value={pilih!} /><p className="text-[13px] text-redup">{a.isi}</p></>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {aksi.map((x) => (
              <label key={x} className={`flex cursor-pointer gap-3 rounded-xl border bg-panel p-3 ${pilih === x ? "border-navy-7 ring-2 ring-[#3b82f633]" : "border-garis-kuat"}`}>
                <input type="radio" name="aksi" value={x} checked={pilih === x} onChange={() => setPilih(x)} className="mt-1" />
                <span><b className="block text-sm text-judul">{ATURAN_ARAHAN[x].label}</b><span className="text-[13px] text-redup">{ATURAN_ARAHAN[x].isi}</span></span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      {a && (
        <>
          <div>
            <Label htmlFor="arahan-catatan">{pilih === "lapor" ? "Hasil pekerjaan" : "Catatan"} {a.wajibCatatan ? `(wajib, minimal ${CATATAN_MIN} karakter)` : "(boleh kosong)"}</Label>
            <textarea id="arahan-catatan" name="catatan" rows={3} maxLength={5000} value={catatan} onChange={(e) => setCatatan(e.target.value)} className={kelas} />
            {g.catatan && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.catatan}</p>}
          </div>
          {pilih === "kembalikan" && (
            <div className="max-w-60">
              <Label htmlFor="arahan-tenggat-baru">Tenggat baru (boleh kosong)</Label>
              <input id="arahan-tenggat-baru" name="tenggat" type="date" min={hariIni} className={`min-h-11 ${kelas}`} />
              {g.tenggat && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.tenggat}</p>}
            </div>
          )}
          {pilih !== "batalkan" && <Lampiran galat={g.berkas} />}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant={pilih === "batalkan" ? "bahaya" : "utama"} disabled={sedang || kurang}>{sedang ? "Menyimpan…" : pilih === "lapor" ? "Kirim laporan ke Sekda" : a.label}</Button>
            {kurang && <span className="text-[13px] text-redup">Tulis {pilih === "lapor" ? "hasilnya" : "catatannya"} dulu.</span>}
          </div>
        </>
      )}
      {(s?.pesan || g.aksi) && <p role="alert" className="text-[13px] font-semibold text-bahaya">{s?.pesan ?? g.aksi}</p>}
    </form>
  );
}

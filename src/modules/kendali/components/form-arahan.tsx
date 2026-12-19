"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { Button, Label } from "@/core/ui";
import { buatArahanAction } from "../arahan-actions";
import { Lampiran } from "./lampiran";

const kelas = "min-h-11 w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617] aria-invalid:border-bahaya";
const Galat = ({ t }: { t?: string }) => (t ? <p className="mt-1 text-[13px] font-bold text-bahaya">{t}</p> : null);

interface Kelompok { kelompok: string; isi: { nilai: string; label: string; berakun: boolean }[] }

/** Sekda memberi arahan ke satu atau beberapa penerima. Isi dan tenggat wajib (AR-02). */
export function FormArahan({ penerima, awal, hariIni }: { penerima: Kelompok[]; hariIni: string; awal: { rekomendasiId: string; judul: string; isi: string; penerima: string[] } | null }) {
  const [s, kirim, sedang] = useActionState(buatArahanAction, undefined);
  const [v, setV] = useState({ judul: awal?.judul ?? "", isi: awal?.isi ?? "", tenggat: "", penerima: awal?.penerima ?? [] });
  const g = s?.galat ?? {};
  const pilih = (nilai: string[], nyala: boolean) => setV((x) => ({ ...x, penerima: nyala ? [...new Set([...x.penerima, ...nilai])] : x.penerima.filter((p) => !nilai.includes(p)) }));
  const tanpaAkun = penerima.flatMap((k) => k.isi).filter((p) => v.penerima.includes(p.nilai) && !p.berakun);

  return (
    // onReset: React mengosongkan formulir setelah action; pilihan penerima harus tetap saat isian ditolak.
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4" noValidate>
      <input type="hidden" name="rekomendasiId" value={awal?.rekomendasiId ?? ""} />
      {awal && <p className="rounded-md bg-[#f3f8ff] px-3 py-2.5 text-[13px]">Isian awal diambil dari keputusan Bupati. Sesuaikan menjadi tugas yang jelas.</p>}
      <div>
        <Label htmlFor="arahan-judul">Judul arahan</Label>
        <input id="arahan-judul" name="judul" value={v.judul} onChange={(e) => setV({ ...v, judul: e.target.value })} maxLength={200} className={kelas} aria-invalid={g.judul ? true : undefined} />
        <Galat t={g.judul} />
      </div>
      <div>
        <Label htmlFor="arahan-isi">Yang harus dikerjakan</Label>
        <textarea id="arahan-isi" name="isi" rows={5} value={v.isi} onChange={(e) => setV({ ...v, isi: e.target.value })} maxLength={5000} className={kelas} aria-invalid={g.isi ? true : undefined} />
        <Galat t={g.isi} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-[#4a617c]">Penerima ({v.penerima.length} dipilih)</legend>
        <div className="max-h-72 space-y-3 overflow-y-auto rounded-md border border-garis-kuat px-3 py-2.5">
          {penerima.map((k) => {
            const semua = k.isi.map((p) => p.nilai);
            const penuh = semua.every((p) => v.penerima.includes(p));
            return (
              <div key={k.kelompok}>
                <p className="flex items-center justify-between text-[13px] font-bold text-judul">
                  {k.kelompok}
                  <button type="button" onClick={() => pilih(semua, !penuh)} className="min-h-8 rounded px-2 font-semibold text-navy-7 hover:bg-cekung">{penuh ? "Kosongkan" : "Pilih semua"}</button>
                </p>
                <div className="grid gap-x-4 sm:grid-cols-2">
                  {k.isi.map((p) => (
                    <label key={p.nilai} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
                      <input type="checkbox" name="penerima" value={p.nilai} checked={v.penerima.includes(p.nilai)} onChange={(e) => pilih([p.nilai], e.target.checked)} />
                      <span>{p.label}{!p.berakun && <span className="text-[12px] text-waspada"> (belum ada akun)</span>}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <Galat t={g.penerima} />
        {tanpaAkun.length > 0 && <p className="mt-1.5 text-[13px] font-semibold text-waspada">{tanpaAkun.length} penerima belum punya akun, jadi belum bisa membaca arahan ini. Minta Admin membuatkan akunnya.</p>}
      </fieldset>
      <div className="max-w-60">
        <Label htmlFor="arahan-tenggat">Tenggat</Label>
        <input id="arahan-tenggat" name="tenggat" type="date" min={hariIni} value={v.tenggat} onChange={(e) => setV({ ...v, tenggat: e.target.value })} className={kelas} aria-invalid={g.tenggat ? true : undefined} />
        <Galat t={g.tenggat} />
      </div>
      <Lampiran galat={g.berkas} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="utama" disabled={sedang}><Send aria-hidden="true" /> {sedang ? "Mengirim…" : "Kirim arahan"}</Button>
        {s?.pesan && <p role="alert" className="text-[13px] font-semibold text-bahaya">{s.pesan}</p>}
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { Button, Label } from "@/core/ui";
import { kirimRekomendasiAction } from "../actions";
import { LABEL_URGENSI, type Urgensi } from "../aturan";
import { Lampiran } from "./lampiran";

const kelas = "min-h-11 w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617] aria-invalid:border-bahaya";
const Galat = ({ t }: { t?: string }) => (t ? <p className="mt-1 text-[13px] font-bold text-bahaya">{t}</p> : null);

/** Koordinator mengirim rekomendasi kebijakan. Dasar data dimensi dilampirkan otomatis oleh server. */
export function FormKirimRekomendasi({ dimensi, awal }: { dimensi: { no: number; nama: string }[]; awal: { masalahId: string; dimensiNo: number; isu: string; usulan: string } | null }) {
  const [s, kirim, sedang] = useActionState(kirimRekomendasiAction, undefined);
  const [v, setV] = useState({ dimensiNo: String(awal?.dimensiNo ?? dimensi[0]?.no ?? ""), isu: awal?.isu ?? "", usulan: awal?.usulan ?? "", urgensi: "biasa" as Urgensi });
  const g = s?.galat ?? {};
  return (
    // onReset: React mengosongkan formulir setelah action; isian harus tetap saat ditolak.
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4" noValidate>
      <input type="hidden" name="masalahId" value={awal?.masalahId ?? ""} />
      {dimensi.length > 1 && !awal ? (
        <div>
          <Label htmlFor="rek-dimensi">Dimensi</Label>
          <select id="rek-dimensi" name="dimensiNo" value={v.dimensiNo} onChange={(e) => setV({ ...v, dimensiNo: e.target.value })} className={kelas}>
            {dimensi.map((d) => <option key={d.no} value={d.no}>{d.no}. {d.nama}</option>)}
          </select>
        </div>
      ) : (
        <input type="hidden" name="dimensiNo" value={v.dimensiNo} />
      )}
      <div>
        <Label htmlFor="rek-isu">Isu yang perlu diputuskan</Label>
        <input id="rek-isu" name="isu" value={v.isu} onChange={(e) => setV({ ...v, isu: e.target.value })} maxLength={200} className={kelas} aria-invalid={g.isu ? true : undefined} />
        <Galat t={g.isu} />
      </div>
      <div>
        <Label htmlFor="rek-usulan">Usulan kebijakan</Label>
        <textarea id="rek-usulan" name="usulan" rows={6} value={v.usulan} onChange={(e) => setV({ ...v, usulan: e.target.value })} maxLength={5000} className={kelas} aria-invalid={g.usulan ? true : undefined} placeholder="Apa yang diusulkan, siapa yang melaksanakan, dan kapan." />
        <Galat t={g.usulan} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-[#4a617c]">Urgensi</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(LABEL_URGENSI) as Urgensi[]).map((x) => (
            <label key={x} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 text-sm font-semibold ${v.urgensi === x ? "border-navy-7 bg-[#eef4fb]" : "border-garis-kuat"}`}>
              <input type="radio" name="urgensi" value={x} checked={v.urgensi === x} onChange={() => setV({ ...v, urgensi: x })} /> {LABEL_URGENSI[x]}
            </label>
          ))}
        </div>
      </fieldset>
      <Lampiran galat={g.berkas} />
      <p className="rounded-md bg-cekung px-3 py-2.5 text-[13px] text-redup">Capaian dimensi, jumlah langkah bermasalah, dan masalah yang belum selesai dilampirkan otomatis sebagai dasar data.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="utama" disabled={sedang}><Send aria-hidden="true" /> {sedang ? "Mengirim…" : "Kirim ke Sekda"}</Button>
        {s?.pesan && <p role="alert" className="text-[13px] font-semibold text-bahaya">{s.pesan}</p>}
      </div>
    </form>
  );
}

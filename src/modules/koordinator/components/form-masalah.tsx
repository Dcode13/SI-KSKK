"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { simpanMasalahAction } from "../actions";
import { KELAS_ISIAN, Kolom } from "./kolom";

export interface IsiMasalah {
  id: string;
  judul: string;
  penyebab: string;
  tindakLanjut: string;
  penanggungJawab: string;
  tenggat: string;
  lintasSektor: boolean;
  opdIds: string[];
}

/** Catat atau ubah satu masalah di register (KO-04). */
export function FormMasalah({ dimensiNo, opd, awal, asal = "" }: { dimensiNo: number; opd: { id: string; nama: string }[]; awal: IsiMasalah; asal?: string }) {
  const [s, kirim, sedang] = useActionState(simpanMasalahAction, undefined);
  const [v, setV] = useState(awal);
  const g = s?.galat ?? {};
  const atur = (k: keyof IsiMasalah) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));

  return (
    // onReset: React mengosongkan formulir setelah action; pilihan OPD harus tetap saat isian ditolak.
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4" noValidate>
      <input type="hidden" name="id" value={v.id} />
      <input type="hidden" name="dimensiNo" value={dimensiNo} />
      <input type="hidden" name="asal" value={asal} />
      <Kolom id="masalah-judul" label="Judul masalah" galat={g.judul}>
        <input id="masalah-judul" name="judul" value={v.judul} onChange={atur("judul")} maxLength={200} className={KELAS_ISIAN} aria-invalid={g.judul ? true : undefined} />
      </Kolom>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-[#4a617c]">Perangkat daerah terkait ({v.opdIds.length} dipilih)</legend>
        <div className="grid max-h-52 gap-x-4 overflow-y-auto rounded-md border border-garis-kuat px-3 py-2 sm:grid-cols-2">
          {opd.map((o) => (
            <label key={o.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                name="opdIds"
                value={o.id}
                checked={v.opdIds.includes(o.id)}
                onChange={(e) => setV((x) => ({ ...x, opdIds: e.target.checked ? [...x.opdIds, o.id] : x.opdIds.filter((i) => i !== o.id) }))}
              />
              {o.nama}
            </label>
          ))}
        </div>
        {g.opdIds && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.opdIds}</p>}
      </fieldset>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-md bg-cekung px-3 py-2.5 text-sm">
        <input type="checkbox" name="lintasSektor" value="ya" checked={v.lintasSektor} onChange={(e) => setV((x) => ({ ...x, lintasSektor: e.target.checked }))} className="mt-1" />
        <span><b>Masalah lintas sektor</b><span className="block text-[13px] text-redup">Penyelesaiannya butuh koordinasi beberapa perangkat daerah.</span></span>
      </label>
      <Kolom id="masalah-penyebab" label="Penyebab" galat={g.penyebab}>
        <textarea id="masalah-penyebab" name="penyebab" rows={3} value={v.penyebab} onChange={atur("penyebab")} maxLength={2000} className={KELAS_ISIAN} aria-invalid={g.penyebab ? true : undefined} />
      </Kolom>
      <Kolom id="masalah-tindak" label="Tindak lanjut" galat={g.tindakLanjut} bantu="Tindak lanjut, penanggung jawab, dan tenggat boleh menyusul, tetapi wajib ada sebelum masalah ditangani.">
        <textarea id="masalah-tindak" name="tindakLanjut" rows={3} value={v.tindakLanjut} onChange={atur("tindakLanjut")} maxLength={2000} className={KELAS_ISIAN} />
      </Kolom>
      <div className="grid gap-4 sm:grid-cols-2">
        <Kolom id="masalah-pj" label="Penanggung jawab" galat={g.penanggungJawab}>
          <input id="masalah-pj" name="penanggungJawab" value={v.penanggungJawab} onChange={atur("penanggungJawab")} maxLength={200} className={KELAS_ISIAN} placeholder="Nama atau jabatan" />
        </Kolom>
        <Kolom id="masalah-tenggat" label="Tenggat" galat={g.tenggat}>
          <input id="masalah-tenggat" name="tenggat" type="date" value={v.tenggat} onChange={atur("tenggat")} className={KELAS_ISIAN} />
        </Kolom>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="utama" disabled={sedang}>{sedang ? "Menyimpan…" : v.id ? "Simpan perubahan" : "Catat masalah"}</Button>
        {s?.pesan && <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>}
      </div>
    </form>
  );
}

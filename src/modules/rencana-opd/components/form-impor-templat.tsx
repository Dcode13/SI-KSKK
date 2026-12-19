"use client";

import { Download, FileSpreadsheet, FileUp, Upload } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { imporTemplatAction } from "../actions";
import { Pesan } from "./pesan";

/** Panel rencana kerja lewat Excel: unduh templat, lalu unggah kembali setelah diisi (keputusan 0003). */
export function FormImporTemplat({ opdId, opdNama }: { opdId: string; opdNama: string }) {
  const [s, kirim, sedang] = useActionState(imporTemplatAction, undefined);
  const [namaBerkas, setNamaBerkas] = useState<string | null>(null);

  return (
    <section className="rounded-2xl border border-[#cdeedb] bg-linear-to-br from-white via-white to-[#ecfbf2] p-5 shadow-panel">
      <div className="flex flex-wrap items-start gap-4">
        <span className="grid size-14 flex-none place-items-center rounded-2xl bg-linear-to-br from-[#22c55e] to-[#15803d] text-white shadow-md">
          <FileSpreadsheet className="size-7" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold text-judul">Isi rencana kerja lewat Excel</h2>
          <p className="mt-0.5 text-sm text-redup">
            Templat dibuat khusus untuk <b className="text-tinta">{opdNama}</b> dan berisi langkah Instrumennya. Isi <b className="text-tinta">rincian tahapan</b> di bawah setiap langkah dan
            <b className="text-tinta"> kegiatan khusus OPD</b> di bagian bawah setiap lembar, lalu unggah kembali.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-xl border border-garis bg-panel p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-judul">
            <span className="grid size-6 place-items-center rounded-full bg-[#dcfce7] text-[12px] font-extrabold text-[#15803d]">1</span>
            Unduh templat
          </p>
          <p className="text-[13px] text-redup">Satu lembar per dimensi. Petunjuk singkat ada di lembar pertama.</p>
          {/* Rute unduhan, bukan halaman: pakai <a> biasa supaya berkas terunduh. */}
          <a
            href="/api/templat-rencana"
            className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#15803d] px-4 py-2 text-center text-sm font-bold text-white shadow-sm hover:bg-[#166534]"
          >
            <Download className="size-4" aria-hidden="true" /> Unduh templat {opdNama}
          </a>
        </div>

        <form action={kirim} className="flex flex-col gap-3 rounded-xl border border-garis bg-panel p-4">
          <input type="hidden" name="opdId" value={opdId} />
          <p className="flex items-center gap-2 text-sm font-bold text-judul">
            <span className="grid size-6 place-items-center rounded-full bg-[#dbeafe] text-[12px] font-extrabold text-[#1d4ed8]">2</span>
            Unggah templat yang sudah diisi
          </p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-dashed border-[#9db7d3] bg-[#f6f9fd] px-3 text-sm hover:bg-[#eef4fb]">
            <FileUp className="size-5 flex-none text-navy-7" aria-hidden="true" />
            <span className={`min-w-0 flex-1 truncate ${namaBerkas ? "font-semibold text-tinta" : "text-redup"}`}>{namaBerkas ?? "Pilih berkas .xlsx…"}</span>
            <input
              name="berkas"
              type="file"
              required
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => setNamaBerkas(e.target.files?.[0]?.name ?? null)}
            />
          </label>
          <Button type="submit" variant="utama" disabled={sedang || !namaBerkas} className="mt-auto">
            <Upload className="size-4" aria-hidden="true" /> {sedang ? "Membaca templat…" : "Unggah templat"}
          </Button>
        </form>
      </div>

      <div className="mt-3 space-y-2">
        <Pesan s={s} />
        {s?.kesalahan && s.kesalahan.length > 0 && (
          <ul className="max-h-60 list-disc space-y-0.5 overflow-y-auto rounded-md bg-bahaya-1 py-2 pl-8 pr-3 text-[13px]">
            {s.kesalahan.map((g, i) => (
              <li key={i}>{g.lembar ? <b>{g.lembar}{g.baris ? `, baris ${g.baris}` : ""}: </b> : null}{g.pesan}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

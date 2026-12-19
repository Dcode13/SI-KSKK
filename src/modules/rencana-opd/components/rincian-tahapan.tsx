"use client";

import { useActionState } from "react";
import { formatTanggal } from "@/core/lib/tanggal";
import { Button } from "@/core/ui";
import { hapusRincianAction, tambahRincianAction } from "../actions";
import type { RincianTampil } from "../data";
import { Pesan } from "./pesan";

function Hapus({ opdId, id }: { opdId: string; id: string }) {
  const [s, kirim, sedang] = useActionState(hapusRincianAction, undefined);
  return (
    <form action={kirim} className="inline">
      <input type="hidden" name="opdId" value={opdId} />
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={sedang} className="text-[12px] font-semibold text-redup hover:text-bahaya" aria-label="Hapus rincian">{sedang ? "…" : "Hapus"}</button>
      {s?.pesan && !s.berhasil && <Pesan s={s} />}
    </form>
  );
}

/**
 * Rincian tahapan OPD di bawah satu langkah Instrumen (keputusan 0003): catatan kerja,
 * tidak dinilai terpisah. Tanggalnya tidak boleh melewati batas Instrumen.
 */
export function RincianTahapan({ opdId, langkahId, batas, rincian, terkunci = false }: { opdId: string; langkahId: string; batas: string | null; rincian: RincianTampil[]; terkunci?: boolean }) {
  const [s, kirim, sedang] = useActionState(tambahRincianAction, undefined);
  return (
    <details className="mt-4 rounded-lg border border-garis bg-cekung px-4 py-2">
      <summary className="cursor-pointer py-1 text-sm font-bold text-[#4a617c]">
        Rincian tahapan OPD ({rincian.length}) <span className="font-normal text-redup">· tidak dinilai terpisah; sumber buktinya menjadi butir unggahan tambahan</span>
      </summary>
      {rincian.length > 0 && (
        <ol className="mt-2 space-y-1 text-sm">
          {rincian.map((r, i) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-2 border-b border-garis pb-1 last:border-0">
              <span className="text-redup">{r.kode ?? `${i + 1}.`}</span>
              <span className="min-w-0 flex-1">
                {r.uraian}
                {(r.variabel || r.sumberBukti || r.target) && (
                  <span className="block text-[12px] text-redup">
                    {[r.variabel && `Variabel: ${r.variabel}`, r.sumberBukti && `Bukti: ${r.sumberBukti}`, r.target && `Target: ${r.target}`].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
              {r.tanggal && <b className="text-[13px]">{formatTanggal(r.tanggal)}</b>}
              {!terkunci && <Hapus opdId={opdId} id={r.id} />}
            </li>
          ))}
        </ol>
      )}
      {terkunci ? (
        <p className="mt-2 text-[12px] text-redup">Isian langkah ini sedang diproses Tim, jadi rinciannya terkunci.</p>
      ) : (
        <details className="mt-3">
        <summary className="inline-flex cursor-pointer items-center rounded-md border border-garis-kuat bg-panel px-3 py-1.5 text-[13px] font-semibold text-navy-7">+ Tambah rincian</summary>
        <form action={kirim} className="mt-3 grid gap-2 text-sm sm:grid-cols-[6rem_minmax(0,1fr)_10rem]">
          <input type="hidden" name="opdId" value={opdId} />
          <input type="hidden" name="langkahId" value={langkahId} />
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-redup">Kode</span>
            <input name="kode" maxLength={20} placeholder="1.1.1" className="min-h-9 rounded-md border border-garis-kuat bg-panel px-2" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-redup">Tahapan</span>
            <input name="uraian" required minLength={3} maxLength={300} placeholder="mis. Membentuk tim penyusun Renja" className="min-h-9 rounded-md border border-garis-kuat bg-panel px-2" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-redup">Rencana tanggal{batas ? ` (≤ ${formatTanggal(batas)})` : ""}</span>
            <input name="tanggal" type="date" max={batas ?? undefined} className="min-h-9 rounded-md border border-garis-kuat bg-panel px-2" />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-3">
            <span className="text-[12px] text-redup">Variabel / sub indikator</span>
            <input name="variabel" maxLength={500} className="min-h-9 rounded-md border border-garis-kuat bg-panel px-2" />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-3">
            <span className="text-[12px] text-redup">Sumber bukti, pisahkan dengan ; (menjadi butir unggahan tambahan)</span>
            <input name="sumberBukti" maxLength={500} placeholder="mis. SK tim; jadwal penyusunan" className="min-h-9 rounded-md border border-garis-kuat bg-panel px-2" />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[12px] text-redup">Target ketepatan</span>
            <input name="target" maxLength={500} className="min-h-9 rounded-md border border-garis-kuat bg-panel px-2" />
          </label>
          <div className="flex items-end"><Button type="submit" size="kecil" disabled={sedang}>{sedang ? "…" : "Tambah rincian"}</Button></div>
          <div className="sm:col-span-3"><Pesan s={s} /></div>
        </form>
        </details>
      )}
    </details>
  );
}

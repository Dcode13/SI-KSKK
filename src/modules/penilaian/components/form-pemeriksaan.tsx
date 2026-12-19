"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { periksaAction } from "../actions";
import type { Skor } from "../rumus";
import { CATATAN_KEMBALI_MIN } from "../schema";

const PILIHAN: { nilai: Skor; judul: string; uraian: string }[] = [
  { nilai: 100, judul: "100 · Tepat", uraian: "Bukti lengkap dan isinya memenuhi target ketepatan." },
  { nilai: 50, judul: "50 · Sebagian", uraian: "Bukti ada, tetapi belum lengkap atau baru memenuhi sebagian target." },
  { nilai: 0, judul: "0 · Tidak tepat", uraian: "Bukti tidak sesuai dengan target ketepatan." },
];

/** Keputusan Sekretariat atas satu isian: teruskan dengan usulan ketepatan, atau kembalikan ke OPD. */
export function FormPemeriksaan({ realisasiId, usulanSistem }: { realisasiId: string; usulanSistem: Skor }) {
  const [s, kirim, sedang] = useActionState(periksaAction, undefined);
  const [nilai, setNilai] = useState<Skor>(usulanSistem);
  const [catatan, setCatatan] = useState("");
  const panjang = catatan.trim().length;
  const bisaTeruskan = nilai === 100 || panjang > 0;
  const bisaKembalikan = panjang >= CATATAN_KEMBALI_MIN;

  if (s?.berhasil) {
    return <p role="status" className="rounded-[10px] bg-sukses-1 px-4 py-3 text-sm font-semibold text-sukses">{s.pesan}</p>;
  }

  return (
    <form action={kirim} className="space-y-4">
      <input type="hidden" name="realisasiId" value={realisasiId} />
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Usulan ketepatan untuk Sekretaris Tim</legend>
        <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
          {PILIHAN.map((p) => (
            <label
              key={p.nilai}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm ${nilai === p.nilai ? "border-navy-7 bg-[#edf3f9] ring-1 ring-navy-7" : "border-garis-kuat bg-panel hover:bg-cekung"}`}
            >
              <input type="radio" name="ketepatan" value={p.nilai} checked={nilai === p.nilai} onChange={() => setNilai(p.nilai)} className="sr-only" />
              <b className="block">{p.judul}{p.nilai === usulanSistem && <span className="ml-1 text-[12px] font-semibold text-redup">(usulan sistem)</span>}</b>
              <span className="text-[13px] text-redup">{p.uraian}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`catatan-${realisasiId}`} className="mb-1 block text-sm font-bold">Catatan pemeriksaan</label>
        <textarea
          id={`catatan-${realisasiId}`}
          name="catatan"
          rows={3}
          maxLength={2000}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Mis. SK tim sudah ditandatangani, tetapi jadwal penyusunan belum dilampirkan."
          className="w-full rounded-md border border-garis-kuat bg-panel px-2 py-1.5 text-sm"
        />
        <p className="mt-1 text-[12px] text-redup">
          Wajib bila usulan di bawah 100 atau bila isian dikembalikan. Catatan pengembalian dibaca OPD; catatan penerusan hanya dibaca Tim.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" name="keputusan" value="teruskan" variant="utama" disabled={sedang || !bisaTeruskan}>
          {sedang ? "Memproses…" : `Teruskan ke Sekretaris (usulan ${nilai})`}
        </Button>
        <Button type="submit" name="keputusan" value="kembalikan" variant="bahaya" disabled={sedang || !bisaKembalikan}>
          Kembalikan ke OPD
        </Button>
        {!bisaTeruskan && <span className="text-[13px] text-redup">Tulis alasan usulan {nilai} untuk meneruskan.</span>}
        {bisaTeruskan && !bisaKembalikan && <span className="text-[13px] text-redup">Untuk mengembalikan, tulis catatan minimal {CATATAN_KEMBALI_MIN} karakter.</span>}
      </div>
      {s?.pesan && <p role="alert" className="text-[13px] font-semibold text-bahaya">{s.pesan}</p>}
    </form>
  );
}

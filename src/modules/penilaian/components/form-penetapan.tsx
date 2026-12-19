"use client";

import { useActionState, useState } from "react";
import { Button } from "@/core/ui";
import { tetapkanAction } from "../actions";
import { nilaiLangkah, type Skor } from "../rumus";
import { CATATAN_KEMBALI_MIN } from "../schema";

const PILIHAN: { nilai: Skor; judul: string }[] = [
  { nilai: 100, judul: "100 · Tepat" },
  { nilai: 50, judul: "50 · Sebagian" },
  { nilai: 0, judul: "0 · Tidak tepat" },
];

/** Keputusan Sekretaris: tetapkan ketepatan akhir (nilai final) atau kembalikan ke Sekretariat. */
export function FormPenetapan({ realisasiId, usulan, kecepatan, dinilai }: { realisasiId: string; usulan: Skor; kecepatan: Skor | null; dinilai: boolean }) {
  const [s, kirim, sedang] = useActionState(tetapkanAction, undefined);
  const [nilai, setNilai] = useState<Skor>(usulan);
  const [catatan, setCatatan] = useState("");
  const panjang = catatan.trim().length;
  const bedaUsulan = nilai !== usulan;
  const hasil = nilaiLangkah(kecepatan, nilai);

  if (s?.berhasil) return <p role="status" className="rounded-[10px] bg-sukses-1 px-4 py-3 text-sm font-semibold text-sukses">{s.pesan}</p>;

  return (
    <form action={kirim} className="space-y-4">
      <input type="hidden" name="realisasiId" value={realisasiId} />
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Ketepatan akhir</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {PILIHAN.map((p) => (
            <label
              key={p.nilai}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm ${nilai === p.nilai ? "border-navy-7 bg-[#edf3f9] ring-1 ring-navy-7" : "border-garis-kuat bg-panel hover:bg-cekung"}`}
            >
              <input type="radio" name="ketepatan" value={p.nilai} checked={nilai === p.nilai} onChange={() => setNilai(p.nilai)} className="sr-only" />
              <b className="block">{p.judul}</b>
              {p.nilai === usulan && <span className="text-[12px] text-redup">usulan Sekretariat</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="rounded-lg bg-cekung px-4 py-3 text-sm">
        Nilai langkah = (kecepatan <b>{kecepatan ?? "–"}</b> + ketepatan <b>{nilai}</b>) / 2 ={" "}
        <b className="text-lg text-judul">{hasil}</b>
        {kecepatan === null && <span className="block text-[12px] text-redup">Kecepatan tidak bisa dihitung (batas tanpa tanggal), jadi nilai = ketepatan.</span>}
        {!dinilai && <span className="block text-[12px] font-semibold text-waspada">Kegiatan khusus OPD: pemantauan, tidak masuk nilai KSKK.</span>}
      </div>

      <div>
        <label htmlFor={`catatan-tetap-${realisasiId}`} className="mb-1 block text-sm font-bold">Catatan</label>
        <textarea
          id={`catatan-tetap-${realisasiId}`}
          name="catatan"
          rows={3}
          maxLength={2000}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Wajib bila ketepatan akhir berbeda dari usulan, atau bila dikembalikan ke Sekretariat."
          className="w-full rounded-md border border-garis-kuat bg-panel px-2 py-1.5 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" name="keputusan" value="tetapkan" variant="utama" disabled={sedang || (bedaUsulan && panjang === 0)}>
          {sedang ? "Memproses…" : `Tetapkan nilai ${hasil}`}
        </Button>
        <Button type="submit" name="keputusan" value="kembalikan" variant="bahaya" disabled={sedang || panjang < CATATAN_KEMBALI_MIN}>
          Kembalikan ke Sekretariat
        </Button>
        {bedaUsulan && panjang === 0 && <span className="text-[13px] text-redup">Tulis alasan karena berbeda dari usulan.</span>}
      </div>
      <p className="text-[12px] text-redup">Setelah ditetapkan, status menjadi terverifikasi dan final: isian dan buktinya terkunci.</p>
      {s?.pesan && <p role="alert" className="text-[13px] font-semibold text-bahaya">{s.pesan}</p>}
    </form>
  );
}

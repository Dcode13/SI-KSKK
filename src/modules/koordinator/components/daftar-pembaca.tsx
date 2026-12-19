import { Check, Clock } from "lucide-react";
import type { Pembaca } from "../catatan";

/** Keterangan untuk Koordinator: siapa di OPD terkait yang sudah membaca catatan versi terbaru. */
export function DaftarPembaca({ pembaca }: { pembaca: readonly Pembaca[] }) {
  if (pembaca.length === 0) return <p className="text-[13px] text-waspada">Perangkat daerah terkait belum punya akun aktif, jadi catatan ini belum bisa dibaca.</p>;
  return (
    <ul className="space-y-1 text-[13px]">
      {pembaca.map((p, i) => (
        <li key={i} className="flex items-start gap-1.5">
          {p.dibaca ? <Check className="mt-0.5 size-4 flex-none text-sukses" aria-hidden="true" /> : <Clock className="mt-0.5 size-4 flex-none text-redup" aria-hidden="true" />}
          <span><b>{p.nama}</b> <span className="text-redup">({p.opdNama})</span>: {p.dibaca ? `sudah dibaca ${p.dibaca}` : <span className="text-redup">belum dibaca</span>}</span>
        </li>
      ))}
    </ul>
  );
}

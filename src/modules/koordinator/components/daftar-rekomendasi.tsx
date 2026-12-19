import { MessageSquareText } from "lucide-react";
import type { RekomendasiTampil } from "../data";
import { TandaiDibaca } from "./tandai-dibaca";

/** Rekomendasi koordinator untuk satu langkah, terbaru di atas. Tidak tampil bila kosong. `tandai`: layar OPD, membacanya di sini menghapus tanda belum dibaca. */
export function DaftarRekomendasi({ daftar, tandai = false }: { daftar: readonly RekomendasiTampil[]; tandai?: boolean }) {
  if (daftar.length === 0) return null;
  return (
    <section className="mt-4 rounded-xl border border-[#cfe0fb] bg-[#f3f8ff] p-4">
      {tandai && <TandaiDibaca daftar={daftar.map((r) => ({ jenis: "rekomendasi" as const, id: r.id, versi: 1 }))} />}
      <h3 className="flex items-center gap-2 text-sm font-bold text-[#1d4ed8]"><MessageSquareText className="size-4" aria-hidden="true" /> Rekomendasi Koordinator Dimensi</h3>
      <ul className="mt-2 space-y-2.5 text-sm">
        {daftar.map((r) => (
          <li key={r.id}>
            <p className="whitespace-pre-line">{r.isi}</p>
            <p className="text-[12px] text-redup">{r.nama} · {r.waktu}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

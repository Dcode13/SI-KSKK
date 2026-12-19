import { Check, Crown, Landmark, Network } from "lucide-react";
import type { StatusRekomendasi } from "../aturan";

const POSISI: Record<StatusRekomendasi, number> = { di_ketua: 1, ditindaklanjuti: 1, dirapatkan: 1, diarsipkan: 1, ditarik: 0, kajian: 0, di_pengarah: 2, diputuskan: 3 };

/** Gambaran posisi: Koordinator → Sekda → Bupati. */
export function AlurRekomendasi({ status }: { status: StatusRekomendasi }) {
  const kini = POSISI[status];
  const tahap = [{ ikon: Network, label: "Koordinator" }, { ikon: Crown, label: "Sekda" }, { ikon: Landmark, label: "Bupati" }];
  return (
    <ol className="flex items-center" aria-label="Posisi rekomendasi">
      {tahap.map((t, i) => {
        const lewat = i < kini;
        return (
          <li key={t.label} aria-current={i === kini ? "step" : undefined} className={`flex items-center ${i ? "flex-1" : ""}`}>
            {i > 0 && <span className={`mx-2 h-0.5 flex-1 ${i <= kini ? "bg-sukses" : "bg-garis"}`} aria-hidden="true" />}
            <span className="flex flex-col items-center gap-1">
              <span className={`grid size-10 place-items-center rounded-full ${lewat ? "bg-sukses text-white" : i === kini ? "bg-linear-to-br from-[#fbbf24] to-[#d97706] text-white shadow-md" : "bg-cekung text-redup"}`}>
                {lewat ? <Check className="size-5" aria-hidden="true" /> : <t.ikon className="size-5" aria-hidden="true" />}
              </span>
              <span className={`text-[12px] font-bold ${i === kini ? "text-judul" : "text-redup"}`}>{t.label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

import type { NadaBatas } from "@/modules/master";

const WARNA: Record<NadaBatas, string> = {
  lewat: "bg-bahaya text-white",
  dekat: "bg-[#fef3c7] text-waspada",
  aman: "bg-sukses-1 text-sukses",
  menunggu: "bg-ungu-1 text-ungu",
  tanpa_tanggal: "bg-[#edf2f7] text-redup",
};

export function LencanaBatas({ nada, label }: { nada: NadaBatas; label: string }) {
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-bold leading-5 ${WARNA[nada]}`}>{label}</span>;
}

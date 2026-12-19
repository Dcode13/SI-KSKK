import type { JenisBatasDb, StatusKatalog, StatusPeriode } from "@/core/db";
import { LABEL_JENIS_BATAS } from "../aturan-batas";

const dasar = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[12px] font-bold leading-5";

const WARNA_JENIS: Record<JenisBatasDb, string> = {
  tanggal_ta: "bg-info-1 text-info",
  relatif_peristiwa: "bg-ungu-1 text-ungu",
  berkala: "bg-[#e0f2fe] text-[#0369a1]",
  berkelanjutan: "bg-[#edf2f7] text-redup",
  bersyarat: "bg-[#fef3c7] text-waspada",
  belum_dipetakan: "bg-bahaya-1 text-bahaya",
};

export function LencanaJenis({ jenis }: { jenis: JenisBatasDb }) {
  return <span className={`${dasar} ${WARNA_JENIS[jenis]}`}>{LABEL_JENIS_BATAS[jenis]}</span>;
}

const STATUS_KATALOG: Record<StatusKatalog, [string, string]> = {
  draf: ["Draf", "bg-[#fef3c7] text-waspada"],
  berlaku: ["Berlaku", "bg-sukses-1 text-sukses"],
  arsip: ["Arsip", "bg-[#edf2f7] text-redup"],
};

export function LencanaKatalog({ status }: { status: StatusKatalog }) {
  const [t, w] = STATUS_KATALOG[status];
  return <span className={`${dasar} ${w}`}>{t}</span>;
}

const STATUS_PERIODE: Record<StatusPeriode, [string, string]> = {
  persiapan: ["Persiapan", "bg-[#fef3c7] text-waspada"],
  berjalan: ["Berjalan", "bg-sukses-1 text-sukses"],
  ditutup: ["Ditutup", "bg-[#edf2f7] text-redup"],
};

export function LencanaPeriode({ status }: { status: StatusPeriode }) {
  const [t, w] = STATUS_PERIODE[status];
  return <span className={`${dasar} ${w}`}>{t}</span>;
}

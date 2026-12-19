import { BarChart3, Coins, FileText, Landmark, ShieldCheck, ShoppingCart, UserRound, Users, Warehouse, type LucideIcon } from "lucide-react";

/** Warna dan ikon tiap dimensi KSKK untuk kartu (pola desain dari pengguna, 19 Des 2026). */
export interface TemaDimensi {
  ikon: LucideIcon;
  /** Gradasi petak ikon. */
  petak: string;
  /** Warna pil "Dimensi n" dan tombol. */
  pil: string;
  tombol: string;
  /** Rona latar dan garis kartu. */
  kartu: string;
}

const TEMA: Record<number, TemaDimensi> = {
  1: { ikon: BarChart3, petak: "from-[#3b82f6] to-[#1d4ed8]", pil: "bg-[#dbeafe] text-[#1d4ed8]", tombol: "bg-[#dbeafe] text-[#1e3a8a] hover:bg-[#bfdbfe]", kartu: "border-[#cfe0fb] to-[#e8f1ff]" },
  2: { ikon: Coins, petak: "from-[#22c55e] to-[#15803d]", pil: "bg-[#dcfce7] text-[#15803d]", tombol: "bg-[#dcfce7] text-[#14532d] hover:bg-[#bbf7d0]", kartu: "border-[#c9eed6] to-[#e7f8ee]" },
  3: { ikon: ShoppingCart, petak: "from-[#fb923c] to-[#ea580c]", pil: "bg-[#ffedd5] text-[#c2410c]", tombol: "bg-[#ffedd5] text-[#9a3412] hover:bg-[#fed7aa]", kartu: "border-[#fbdcc2] to-[#fff1e5]" },
  4: { ikon: Users, petak: "from-[#a78bfa] to-[#7c3aed]", pil: "bg-[#ede9fe] text-[#6d28d9]", tombol: "bg-[#ede9fe] text-[#4c1d95] hover:bg-[#ddd6fe]", kartu: "border-[#e0d7fb] to-[#f3effe]" },
  5: { ikon: UserRound, petak: "from-[#2dd4bf] to-[#0f766e]", pil: "bg-[#ccfbf1] text-[#0f766e]", tombol: "bg-[#ccfbf1] text-[#134e4a] hover:bg-[#99f6e4]", kartu: "border-[#c5efe8] to-[#e6faf6]" },
  6: { ikon: Warehouse, petak: "from-[#a3c94a] to-[#65a30d]", pil: "bg-[#ecfccb] text-[#4d7c0f]", tombol: "bg-[#ecfccb] text-[#365314] hover:bg-[#d9f99d]", kartu: "border-[#ddefc0] to-[#f2fae2]" },
  7: { ikon: Landmark, petak: "from-[#fbbf24] to-[#d97706]", pil: "bg-[#fef3c7] text-[#b45309]", tombol: "bg-[#fef3c7] text-[#78350f] hover:bg-[#fde68a]", kartu: "border-[#f6e2a8] to-[#fff8e1]" },
  8: { ikon: ShieldCheck, petak: "from-[#38bdf8] to-[#0369a1]", pil: "bg-[#e0f2fe] text-[#0369a1]", tombol: "bg-[#e0f2fe] text-[#0c4a6e] hover:bg-[#bae6fd]", kartu: "border-[#c8e6f8] to-[#e9f6fe]" },
  9: { ikon: FileText, petak: "from-[#60a5fa] to-[#1e40af]", pil: "bg-[#e0e7ff] text-[#3730a3]", tombol: "bg-[#e0e7ff] text-[#312e81] hover:bg-[#c7d2fe]", kartu: "border-[#d5dcfb] to-[#eef1ff]" },
};

export const temaDimensi = (no: number): TemaDimensi => TEMA[no] ?? TEMA[1]!;

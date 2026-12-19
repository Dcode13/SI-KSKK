"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { IKON_MENU } from "./ikon-menu";
import type { ItemMenu } from "./menu";

type Angka = Partial<Record<string, number>>;

/**
 * Angka merah per menu. Layout tidak dimuat ulang saat pindah halaman, jadi angkanya diambil lagi
 * setiap pindah halaman. Peran tanpa menu berangka tidak mengambil apa pun.
 */
function useAngkaMenu(awal: Angka, jalur: string): Angka {
  const kunci = JSON.stringify(awal);
  const [ambil, setAmbil] = useState<{ kunci: string; angka: Angka } | null>(null);
  useEffect(() => {
    if (kunci === "{}") return;
    const batal = new AbortController();
    fetch("/api/angka-menu", { signal: batal.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((angka: Angka | null) => angka && setAmbil({ kunci, angka }))
      .catch(() => {}); // jaringan putus: angka terakhir tetap dipakai
    return () => batal.abort();
  }, [kunci, jalur]);
  return ambil?.kunci === kunci ? ambil.angka : awal;
}

/** Menu samping: menu aktif berlatar kuning (desain pengguna 19 Des 2026). */
export function MenuNavigasi({ menu, angkaAwal }: { menu: ItemMenu[]; angkaAwal: Angka }) {
  const jalur = usePathname();
  const semuaAngka = useAngkaMenu(angkaAwal, jalur);
  // Menu aktif = href terpanjang yang menjadi awalan jalur sekarang (supaya /master/katalog tidak menyalakan /master).
  const aktif = menu
    .filter((m) => (jalur === m.href || jalur.startsWith(`${m.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label="Menu" className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:flex-col">
      {menu.map((m) => {
        const Ikon = IKON_MENU[m.href] ?? ClipboardCheck;
        const nyala = m.href === aktif;
        const angka = semuaAngka[m.href] ?? 0;
        return (
          <Link
            key={m.label}
            href={m.href as Route}
            aria-current={nyala ? "page" : undefined}
            className={`flex flex-none items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold md:flex-auto ${
              nyala ? "bg-linear-to-r from-[#fcd34d] to-[#f5b400] text-navy shadow-md" : "text-white hover:bg-[#1b3a59]"
            }`}
          >
            <Ikon className="size-5 flex-none" aria-hidden="true" />
            <span className="flex-1">{m.label}</span>
            {angka > 0 && (
              <span className="grid min-w-6 place-items-center rounded-full bg-[#dc2626] px-1.5 py-0.5 text-[12px] font-extrabold leading-tight text-white">
                {angka > 99 ? "99+" : angka}<span className="sr-only"> perlu dibuka</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

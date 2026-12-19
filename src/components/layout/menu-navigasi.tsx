"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import { IKON_MENU } from "./ikon-menu";
import { menuAktif, useAngkaMenuAktif, type MenuRingkas } from "./kerangka-aplikasi";

/** Menu samping (juga isi laci menu di ponsel): menu aktif berlatar kuning (desain pengguna 19 Des 2026). */
export function MenuNavigasi({ menu }: { menu: MenuRingkas[] }) {
  const jalur = usePathname();
  const semuaAngka = useAngkaMenuAktif();
  const aktif = menuAktif(menu, jalur)?.href;
  return (
    <nav aria-label="Menu" className="flex flex-col gap-1">
      {menu.map((m) => {
        const Ikon = IKON_MENU[m.href] ?? ClipboardCheck;
        const nyala = m.href === aktif;
        const angka = semuaAngka[m.href] ?? 0;
        return (
          <Link
            key={m.label}
            href={m.href}
            aria-current={nyala ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-bold md:min-h-0 md:text-sm ${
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

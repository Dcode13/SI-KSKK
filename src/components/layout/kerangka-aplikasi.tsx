"use client";

import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BookOpenText, Menu, X } from "lucide-react";
import logo from "../../../public/brand/logo-kskk.webp";
import type { ItemMenu } from "./menu";

type Angka = Partial<Record<string, number>>;
export type MenuRingkas = Pick<ItemMenu, "label" | "href">;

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

const KonteksAngka = createContext<Angka>({});
/** Angka merah menu, sama untuk menu samping dan tombol menu di ponsel (diambil sekali per halaman). */
export const useAngkaMenuAktif = () => useContext(KonteksAngka);

/** Menu aktif = href terpanjang yang menjadi awalan jalur sekarang (supaya /master/katalog tidak menyalakan /master). */
export function menuAktif(menu: readonly MenuRingkas[], jalur: string): MenuRingkas | undefined {
  return menu
    .filter((m) => jalur === m.href || jalur.startsWith(`${m.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/**
 * Kerangka halaman aplikasi. Layar lebar (md ke atas): menu samping tetap di kiri, seperti sebelumnya.
 * Ponsel: bilah atas dengan tombol menu (hamburger); menu samping menjadi laci yang bergeser dari kiri.
 * Laci tertutup dengan tombol X, Esc, ketuk latar, memilih menu, mengirim formulir di dalamnya (ganti
 * peran, keluar), atau saat layar melebar. Selama laci terbuka, isi halaman tidak bisa difokus (inert)
 * dan tidak bergulir.
 */
export function KerangkaAplikasi({
  menu,
  angkaAwal,
  samping,
  children,
}: {
  menu: MenuRingkas[];
  angkaAwal: Angka;
  /** Isi menu samping / laci (dirender server). */
  samping: React.ReactNode;
  children: React.ReactNode;
}) {
  const jalur = usePathname();
  const angka = useAngkaMenu(angkaAwal, jalur);
  const totalAngka = Object.values(angka).reduce<number>((n, x) => n + (x ?? 0), 0);
  const aktif = menuAktif(menu, jalur);

  // Laci hanya terbuka di jalur tempat ia dibuka: berpindah halaman otomatis menutupnya.
  const [dibukaDi, setDibukaDi] = useState<string | null>(null);
  const buka = dibukaDi === jalur;
  const tombolRef = useRef<HTMLButtonElement>(null);
  const laciRef = useRef<HTMLElement>(null);

  const tutup = useCallback((kembalikanFokus: boolean) => {
    // Tombol menu baru bisa difokus setelah bilah atas tidak lagi inert, jadi perubahan diterapkan dulu.
    flushSync(() => setDibukaDi(null));
    if (kembalikanFokus) tombolRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!buka) return;
    laciRef.current?.querySelector<HTMLElement>("[data-fokus-awal]")?.focus();
    const tekan = (e: KeyboardEvent) => e.key === "Escape" && tutup(true);
    const layarLebar = window.matchMedia("(min-width: 48rem)");
    const melebar = () => layarLebar.matches && tutup(false);
    const akar = document.documentElement;
    const gulirLama = akar.style.overflow;
    akar.style.overflow = "hidden";
    document.addEventListener("keydown", tekan);
    layarLebar.addEventListener("change", melebar);
    return () => {
      akar.style.overflow = gulirLama;
      document.removeEventListener("keydown", tekan);
      layarLebar.removeEventListener("change", melebar);
    };
  }, [buka, tutup]);

  return (
    <KonteksAngka.Provider value={angka}>
      <div className="min-h-dvh md:pl-62">
        {/* Bilah atas ponsel. */}
        <div inert={buka} className="sticky top-0 z-30 flex h-15 items-center gap-1.5 bg-navy pr-3 pl-1.5 text-white shadow-[0_6px_18px_#0f172a2e] md:hidden">
          <button
            ref={tombolRef}
            type="button"
            onClick={() => setDibukaDi(jalur)}
            aria-label={totalAngka > 0 ? `Buka menu, ${totalAngka} perlu dibuka` : "Buka menu"}
            aria-expanded={buka}
            aria-controls="menu-utama"
            className="relative grid size-12 flex-none place-items-center rounded-xl hover:bg-white/10 active:bg-white/15"
          >
            <Menu className="size-6.5" aria-hidden="true" />
            {totalAngka > 0 && (
              <span aria-hidden="true" className="absolute top-1.5 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-[#dc2626] px-1 text-[10px] font-extrabold leading-none text-white ring-2 ring-navy">
                {totalAngka > 99 ? "99+" : totalAngka}
              </span>
            )}
          </button>
          <Link href="/beranda" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1 pr-1">
            <Image src={logo} alt="" width={32} className="flex-none" />
            <span className="min-w-0">
              <b className="block text-[19px] font-extrabold leading-none tracking-wide">SI <i className="not-italic text-oranye">KSKK</i></b>
              {aktif && <span className="mt-1 block truncate text-xs font-semibold text-[#b7c5d4]">{aktif.label}</span>}
            </span>
          </Link>
          <Link
            href={"/panduan" as Route}
            aria-label="Panduan"
            className="grid size-10 flex-none place-items-center rounded-full bg-linear-to-br from-[#fbbf24] to-[#d97706] text-white shadow-sm"
          >
            <BookOpenText className="size-5" aria-hidden="true" />
          </Link>
        </div>

        {/* Latar gelap di belakang laci (ponsel). */}
        <div
          aria-hidden="true"
          onClick={() => tutup(true)}
          className={`fixed inset-0 z-40 bg-[#081a2d]/55 backdrop-blur-[2px] md:hidden ${
            buka ? "visible opacity-100 [transition:opacity_200ms]" : "invisible opacity-0 [transition:opacity_200ms,visibility_0s_linear_200ms]"
          }`}
        />

        <aside
          ref={laciRef}
          id="menu-utama"
          aria-label="Menu utama"
          // Memilih menu atau mengirim formulir di laci langsung menutupnya, tanpa menunggu halaman berikutnya.
          onClick={(e) => (e.target as HTMLElement).closest("a[href]") && setDibukaDi(null)}
          onSubmit={() => setDibukaDi(null)}
          // Terbuka: langsung kelihatan (supaya tombol tutup bisa difokus) lalu bergeser masuk. Tertutup: bergeser
          // keluar dulu, baru disembunyikan dari fokus dan pembaca layar.
          className={`fixed inset-y-0 left-0 z-50 flex w-[min(20rem,86vw)] flex-col gap-1.5 overflow-y-auto overscroll-contain bg-navy px-3.5 pt-4 pb-6 text-[#a4b5c9] shadow-2xl md:visible md:z-20 md:w-62 md:translate-x-0 md:pt-6 md:pb-32 md:shadow-none md:transition-none ${
            buka ? "visible translate-x-0 [transition:translate_200ms_ease-out]" : "invisible -translate-x-full [transition:translate_200ms_ease-out,visibility_0s_linear_200ms]"
          }`}
        >
          <button
            type="button"
            data-fokus-awal
            onClick={() => tutup(true)}
            aria-label="Tutup menu"
            className="absolute top-3.5 right-3 z-10 grid size-10 place-items-center rounded-lg text-[#c9d6e3] hover:bg-white/10 hover:text-white md:hidden"
          >
            <X className="size-5.5" aria-hidden="true" />
          </button>
          {samping}
        </aside>

        <div inert={buka} className="min-w-0">{children}</div>
      </div>
    </KonteksAngka.Provider>
  );
}

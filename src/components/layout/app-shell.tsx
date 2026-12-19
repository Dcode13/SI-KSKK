import Image from "next/image";
import Link from "next/link";
import { BookOpenText, KeyRound } from "lucide-react";
import { LABEL_PERAN, peranUnik, uraianPeran, type PenggunaSesi } from "@/core/auth/peran";
import { gantiPeranAction, TombolKeluar } from "@/modules/autentikasi";
import logo from "../../../public/brand/logo-kskk.webp";
import { angkaMenu } from "./angka-menu";
import { MENU } from "./menu";
import { MenuNavigasi } from "./menu-navigasi";
import { PemilihPeran } from "./pemilih-peran";

export async function AppShell({ pengguna, children }: { pengguna: PenggunaSesi; children: React.ReactNode }) {
  const menu = MENU[pengguna.peranAktif];
  const pilihan = peranUnik(pengguna.semuaPeran).map((p) => ({ nilai: p, label: LABEL_PERAN[p] }));
  // Peran OPD: nama perangkat daerah tampil di bawah logo.
  const opdNama = pengguna.semuaPeran.find((c) => c.peran === pengguna.peranAktif && c.opdNama)?.opdNama ?? null;
  const angka = await angkaMenu(pengguna);
  return (
    <div className="min-h-dvh md:pl-62">
      <aside className="relative flex flex-wrap items-center gap-2.5 bg-navy px-4 py-3.5 text-[#a4b5c9] md:fixed md:inset-y-0 md:left-0 md:w-62 md:flex-col md:flex-nowrap md:items-stretch md:gap-1.5 md:overflow-y-auto md:px-3.5 md:pt-6 md:pb-32">
        <div className="flex flex-1 items-center gap-3 md:flex-none md:px-2 md:pb-5">
          <Image src={logo} alt="" width={40} />
          <b className="whitespace-nowrap text-[24px] font-extrabold leading-none tracking-wide text-white">SI <i className="not-italic text-oranye">KSKK</i></b>
        </div>
        <p className="hidden px-3 pb-2 text-xs font-semibold text-[#8ba1b8] md:block">Menu {LABEL_PERAN[pengguna.peranAktif]}</p>
        <MenuNavigasi menu={menu} angkaAwal={angka} />
        <div className="relative z-10 md:mt-auto md:pt-4">
          <TombolKeluar className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#304761] px-4 text-sm font-semibold text-[#c9d6e3] hover:bg-[#1b3a59] hover:text-white" />
          <div className="mt-3 hidden px-2 text-center md:block">
            {opdNama && <p className="text-[13px] font-semibold leading-snug text-white">{opdNama}</p>}
            <p className="mt-0.5 text-xs font-semibold text-[#b7c5d4]">Kab. Gorontalo Utara</p>
          </div>
        </div>
        {/* Hiasan gelombang kuning (desain pengguna); hanya di layar lebar. */}
        <svg aria-hidden="true" viewBox="0 0 248 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-32 w-full md:block">
          <path d="M0 70 C 60 30, 140 95, 248 40 L248 120 L0 120 Z" fill="#f2b51f" opacity="0.9" />
          <path d="M0 85 C 70 55, 150 110, 248 65 L248 120 L0 120 Z" fill="#102c49" />
        </svg>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex min-h-17 flex-wrap items-center gap-x-4 gap-y-2 border-b border-garis bg-panel px-4 py-2.5 md:px-7">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#415267]">{pengguna.nama}</p>
            <p className="truncate text-[13px] text-redup">{uraianPeran(pengguna)}</p>
          </div>
          <span className="flex-1" />
          <PemilihPeran aksi={gantiPeranAction} pilihan={pilihan} aktif={pengguna.peranAktif} />
          <Link href="/panduan" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#f6e2a8] bg-linear-to-r from-[#fffaf0] to-[#fdf1c7] py-1 pr-4 pl-1.5 text-sm font-bold text-judul shadow-sm transition hover:shadow-md">
            <span className="grid size-7 place-items-center rounded-full bg-linear-to-br from-[#fbbf24] to-[#d97706] text-white"><BookOpenText className="size-4" aria-hidden="true" /></span>
            Panduan
          </Link>
          <Link href="/akun" className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold text-[#3e6489] hover:bg-[#edf1f6]">
            <KeyRound className="size-4" aria-hidden="true" /> Akun
          </Link>
        </header>
        {/* Isi mengikuti lebar layar sampai 1800px; teks panjang dan formulir dibatasi di tempatnya masing-masing. */}
        <main className="mx-auto max-w-[1800px] px-4 pt-5 pb-16 md:px-7">{children}</main>
      </div>
    </div>
  );
}

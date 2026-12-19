import Image from "next/image";
import Link from "next/link";
import { BookOpenText, KeyRound } from "lucide-react";
import { LABEL_PERAN, peranUnik, uraianPeran, type PenggunaSesi } from "@/core/auth/peran";
import { gantiPeranAction, TombolKeluar } from "@/modules/autentikasi";
import logo from "../../../public/brand/logo-kskk.webp";
import { angkaMenu } from "./angka-menu";
import { KerangkaAplikasi } from "./kerangka-aplikasi";
import { MENU } from "./menu";
import { MenuNavigasi } from "./menu-navigasi";
import { PemilihPeran } from "./pemilih-peran";

export async function AppShell({ pengguna, children }: { pengguna: PenggunaSesi; children: React.ReactNode }) {
  // Hanya label dan alamat yang dikirim ke peramban; teks panduan menu (uji) tetap di server.
  const menu = MENU[pengguna.peranAktif].map(({ label, href }) => ({ label, href }));
  const pilihan = peranUnik(pengguna.semuaPeran).map((p) => ({ nilai: p, label: LABEL_PERAN[p] }));
  // Peran OPD: nama perangkat daerah tampil di bawah logo.
  const opdNama = pengguna.semuaPeran.find((c) => c.peran === pengguna.peranAktif && c.opdNama)?.opdNama ?? null;
  const angka = await angkaMenu(pengguna);

  const samping = (
    <>
      <div className="flex items-center gap-3 px-2 pr-12 pb-3 md:pr-2 md:pb-5">
        <Image src={logo} alt="" width={40} />
        <b className="whitespace-nowrap text-[24px] font-extrabold leading-none tracking-wide text-white">SI <i className="not-italic text-oranye">KSKK</i></b>
      </div>
      {/* Ponsel: identitas dan pilihan peran (di layar lebar keduanya ada di header). */}
      <div className="mb-2 space-y-3 rounded-xl border border-[#264563] bg-[#16324f] p-3.5 md:hidden">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-white">{pengguna.nama}</p>
          <p className="text-[13px] leading-snug text-[#b7c5d4]">{uraianPeran(pengguna)}</p>
        </div>
        <PemilihPeran aksi={gantiPeranAction} pilihan={pilihan} aktif={pengguna.peranAktif} id="peran-aktif-laci" gelap />
      </div>
      <p className="px-3 pb-2 text-xs font-semibold text-[#8ba1b8]">Menu {LABEL_PERAN[pengguna.peranAktif]}</p>
      <MenuNavigasi menu={menu} />
      <div className="relative z-10 mt-auto pt-4">
        <div className="mb-3 grid gap-1 border-t border-[#264563] pt-3 md:hidden">
          <Link href="/panduan" className="flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-[15px] font-bold text-white hover:bg-[#1b3a59]">
            <BookOpenText className="size-5 flex-none text-[#fbbf24]" aria-hidden="true" /> Panduan
          </Link>
          <Link href="/akun" className="flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-[15px] font-bold text-white hover:bg-[#1b3a59]">
            <KeyRound className="size-5 flex-none text-[#9cc0e4]" aria-hidden="true" /> Akun & kata sandi
          </Link>
        </div>
        <TombolKeluar className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#304761] px-4 text-sm font-semibold text-[#c9d6e3] hover:bg-[#1b3a59] hover:text-white md:min-h-10 md:rounded-md" />
        <div className="mt-3 px-2 text-center">
          {opdNama && <p className="text-[13px] font-semibold leading-snug text-white">{opdNama}</p>}
          <p className="mt-0.5 text-xs font-semibold text-[#b7c5d4]">Kab. Gorontalo Utara</p>
        </div>
      </div>
      {/* Hiasan gelombang kuning (desain pengguna); hanya di layar lebar. */}
      <svg aria-hidden="true" viewBox="0 0 248 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-32 w-full md:block">
        <path d="M0 70 C 60 30, 140 95, 248 40 L248 120 L0 120 Z" fill="#f2b51f" opacity="0.9" />
        <path d="M0 85 C 70 55, 150 110, 248 65 L248 120 L0 120 Z" fill="#102c49" />
      </svg>
    </>
  );

  return (
    <KerangkaAplikasi menu={menu} angkaAwal={angka} samping={samping}>
      <header className="sticky top-0 z-10 hidden min-h-17 flex-wrap items-center gap-x-4 gap-y-2 border-b border-garis bg-panel px-7 py-2.5 md:flex">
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
    </KerangkaAplikasi>
  );
}

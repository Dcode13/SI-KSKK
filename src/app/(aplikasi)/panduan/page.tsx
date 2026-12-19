import { createElement } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, ClipboardCheck } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { temaDimensi } from "@/components/kskk/tema-dimensi";
import { IKON_MENU } from "@/components/layout/ikon-menu";
import { MENU, RINGKAS_MENU } from "@/components/layout/menu";
import { requireUser } from "@/core/auth/saat-ini";

export const metadata: Metadata = { title: "Panduan" };

/** Panduan tiap menu untuk peran yang sedang aktif. Warna kartunya sama dengan kartu di Beranda. */
export default async function HalamanPanduan() {
  const u = await requireUser();
  const siap = MENU[u.peranAktif].filter((m) => m.uji);
  return (
    <div className="space-y-5">
      <BannerHalaman judul="Panduan" ikon={<BookOpenText className="size-8" aria-hidden="true" />} petak="from-[#fbbf24] to-[#d97706]">
        Cara memakai setiap menu di akun Anda.
      </BannerHalaman>
      {siap.length === 0 && <p className="rounded-xl border border-garis bg-panel p-6 text-sm text-redup shadow-panel">Belum ada menu yang selesai untuk peran ini.</p>}
      <ol className="grid gap-4 min-[100rem]:grid-cols-2">
        {siap.map((m, i) => {
          const tema = temaDimensi(i + 1);
          return (
            <li key={m.label} className={`flex flex-wrap gap-5 rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel ${tema.kartu}`}>
              <span className={`grid size-14 flex-none place-items-center rounded-2xl bg-linear-to-br text-white shadow-md ${tema.petak}`}>
                {createElement(IKON_MENU[m.href] ?? ClipboardCheck, { className: "size-7", "aria-hidden": true })}
              </span>
              <div className="min-w-0 flex-1 basis-72">
                <h2 className="text-lg font-extrabold leading-tight text-judul">{m.label}</h2>
                <p className="mt-0.5 text-sm font-semibold text-[#3d4f63]">{RINGKAS_MENU[m.href]}</p>
                <ul className="mt-3 max-w-4xl list-disc space-y-1.5 pl-5 text-sm marker:text-[#9cb6d0]">
                  {m.uji!.split(/(?<=\.)\s+(?=[A-Z])/).map((k) => <li key={k}>{k}</li>)}
                </ul>
                <Link href={m.href} className={`mt-4 inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-bold ${tema.tombol}`}>
                  Buka menu ini <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

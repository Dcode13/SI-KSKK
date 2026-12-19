"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Jendela isian satu langkah (dialog modal). Dibuka lewat parameter URL `buka`, jadi tetap
 * terbuka setelah Simpan/Unggah (halaman dimuat ulang dengan URL yang sama) dan bisa dibagikan.
 */
export function Popup({ tutupHref, judul, children }: { tutupHref: Route; judul: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={judul}
      onClose={() => router.replace(tutupHref, { scroll: false })}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="m-auto max-h-[92vh] w-[min(46rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-garis bg-panel p-0 text-tinta shadow-2xl backdrop:bg-[#0b1f33]/55"
    >
      <div className="p-5 sm:p-6">{children}</div>
      <div className="sticky bottom-0 flex justify-start border-t border-garis bg-panel px-5 py-3 sm:px-6">
        <button type="button" onClick={() => ref.current?.close()} className="min-h-10 rounded-md px-3 text-sm font-semibold text-navy-7 hover:bg-cekung">
          Tutup
        </button>
      </div>
    </dialog>
  );
}

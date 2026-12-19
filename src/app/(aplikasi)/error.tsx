"use client";

import Link from "next/link";

// Galat tak terduga di dalam aplikasi. Akses tanpa hak ditangani app/forbidden.tsx (403).
// Di produksi pesan galat server disembunyikan Next.js, jadi teks di sini dibuat umum.
export default function GalatAplikasi({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="max-w-xl space-y-4 rounded-xl border border-garis bg-panel p-6 shadow-panel">
      <h1 className="text-2xl font-extrabold">Halaman ini tidak bisa dibuka</h1>
      <p className="text-sm text-redup">
        Terjadi gangguan sementara. Coba lagi, atau kembali ke beranda.
      </p>
      <div className="flex gap-3">
        <button type="button" onClick={reset} className="min-h-11 rounded-md border border-garis-kuat px-4 text-sm font-semibold hover:bg-[#f1f5f8]">Coba lagi</button>
        <Link href="/beranda" className="inline-flex min-h-11 items-center rounded-md bg-navy px-4 text-sm font-semibold text-white">Ke beranda</Link>
      </div>
    </div>
  );
}

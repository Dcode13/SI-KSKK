import Link from "next/link";

// HTTP 403 dari requireRole (forbidden()). Pengguna sudah masuk tetapi peran aktifnya tidak berhak.
export default function Terlarang() {
  return (
    <main className="mx-auto mt-16 max-w-xl space-y-4 rounded-xl border border-garis bg-panel p-6 shadow-panel">
      <p className="text-sm font-bold text-bahaya">403 · Tidak berhak</p>
      <h1 className="text-2xl font-extrabold">Peran aktif Anda tidak berhak membuka halaman ini</h1>
      <p className="text-sm text-redup">
        Bila akun Anda memegang beberapa peran, ganti peran aktif dari bilah atas, lalu buka lagi halaman ini.
      </p>
      <Link href="/beranda" className="inline-flex min-h-11 items-center rounded-md bg-navy px-4 text-sm font-semibold text-white">Ke beranda</Link>
    </main>
  );
}

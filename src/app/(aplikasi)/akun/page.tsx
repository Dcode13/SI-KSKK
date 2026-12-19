import type { Metadata } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { LABEL_PERAN } from "@/core/auth/peran";
import { requireUser } from "@/core/auth/saat-ini";

export const metadata: Metadata = { title: "Akun" };

export default async function Akun() {
  const u = await requireUser();
  return (
    <div className="space-y-5">
      <BannerHalaman judul="Akun saya" />
      <section className="max-w-2xl rounded-xl border border-garis bg-panel p-5 shadow-panel">
        <dl className="grid grid-cols-[9em_minmax(0,1fr)] gap-x-3 gap-y-2 text-[15px]">
          <dt className="text-redup">Nama</dt><dd>{u.nama}</dd>
          <dt className="text-redup">Username</dt><dd>{u.username}</dd>
          <dt className="text-redup">NIP</dt><dd>{u.nip ?? "–"}</dd>
          <dt className="text-redup">Peran</dt>
          <dd>
            <ul className="space-y-1">
              {u.semuaPeran.map((c, i) => (
                <li key={i}>
                  {LABEL_PERAN[c.peran]}
                  {c.dimensiNo ? ` · Dimensi ${c.dimensiNo}` : ""}
                  {c.opdNama ? ` · ${c.opdNama}` : ""}
                </li>
              ))}
            </ul>
          </dd>
        </dl>
        <p className="mt-4 text-sm text-redup">Nama, peran, dan cakupan diubah oleh Sekretariat Tim Pengendali.</p>
      </section>
      <Link href="/akun/ganti-sandi" className="inline-flex min-h-11 items-center rounded-md bg-navy px-4 text-sm font-semibold text-white hover:bg-[#254c70]">
        Ganti kata sandi
      </Link>
    </div>
  );
}

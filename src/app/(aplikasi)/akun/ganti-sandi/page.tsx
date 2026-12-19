import type { Metadata } from "next";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { requireUser } from "@/core/auth/saat-ini";
import { FormGantiSandi } from "@/modules/autentikasi";

export const metadata: Metadata = { title: "Ganti kata sandi" };

export default async function GantiSandi() {
  const u = await requireUser({ bolehWajibGanti: true });
  return (
    <div className="space-y-5">
      <BannerHalaman judul="Ganti kata sandi" />
      {u.wajibGantiSandi && (
        <p className="max-w-lg rounded-md border border-[#f8e7cf] bg-[#fff6ea] px-4 py-3 text-sm">
          <b className="text-[#9a5b14]">Wajib diganti.</b> Akun baru atau kata sandi yang direset Admin harus
          diganti sebelum menu lain bisa dibuka.
        </p>
      )}
      <section className="max-w-lg rounded-xl border border-garis bg-panel p-5 shadow-panel">
        <FormGantiSandi wajib={u.wajibGantiSandi} />
      </section>
    </div>
  );
}

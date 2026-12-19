import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { redirect } from "next/navigation";
import { requireUser } from "@/core/auth/saat-ini";
import { bolehKelola } from "@/modules/master";
import { FormImporKatalog, halamanDaftarKatalog, LencanaKatalog } from "@/modules/master/ui";

export const metadata: Metadata = { title: "Katalog Instrumen" };

const tgl = (d: Date | null) => (d ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "–");

export default async function HalamanDaftarKatalog() {
  const versi = await halamanDaftarKatalog();
  const kelola = bolehKelola(await requireUser());
  // Yang hanya melihat (Sekretaris, Ketua) langsung ke kartu dimensi bila katalognya cuma satu.
  if (!kelola && versi.length === 1) redirect(`/master/katalog/${versi[0]!.id}` as Route);

  return (
    <div className="space-y-5">
      <BannerHalaman judul="Katalog Instrumen">
        Langkah standar kabupaten beserta batas waktu (dasar skor kecepatan) dan target ketepatan. Katalog yang berlaku menjadi patokan penilaian.
      </BannerHalaman>

      <div className={`grid grid-cols-1 items-start gap-5 ${kelola ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : ""}`}>
        <section className="overflow-x-auto rounded-xl border border-garis bg-panel p-2 shadow-panel">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-garis bg-cekung text-left text-[13px] text-redup">
                <th className="px-3 py-2.5 font-semibold">Versi</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 text-right font-semibold">Langkah</th>
                <th className="px-3 py-2.5 font-semibold">Diimpor</th>
                <th className="px-3 py-2.5 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {versi.length === 0 && <tr><td colSpan={5} className="px-3 py-4 text-redup">Belum ada katalog. Impor berkas Instrumen Monev KSKK.</td></tr>}
              {versi.map((v) => (
                <tr key={v.id} className="border-b border-[#f0f3f6] align-top last:border-0">
                  <td className="px-3 py-3">
                    <Link href={`/master/katalog/${v.id}` as Route} className="font-bold text-navy-7 underline-offset-2 hover:underline">{v.nama}</Link>
                    <div className="text-[13px] text-redup">{v.berkas_nama}{v.jumlah_periode ? ` · dipakai ${v.jumlah_periode} periode` : ""}</div>
                  </td>
                  <td className="px-3 py-3"><LencanaKatalog status={v.status} /></td>
                  <td className="px-3 py-3 text-right">
                    <b>{v.jumlah_langkah}</b>
                    {v.pelaksana_belum > 0 && <div className="text-[12px] font-semibold text-bahaya">{v.pelaksana_belum} pelaksana belum</div>}
                  </td>
                  <td className="px-3 py-3 text-[13px] text-redup">{tgl(v.dibuat_pada)}{v.pengimpor ? ` · ${v.pengimpor}` : ""}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-col gap-1.5">
                      <Link href={`/master/katalog/${v.id}` as Route} className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-md border border-garis-kuat px-3 text-[13px] font-semibold hover:bg-[#f1f5f8]">Lihat langkah</Link>
                      {kelola && v.bolehAturPelaksana && (
                        <Link href={`/master/katalog/${v.id}/pelaksana` as Route} className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-md bg-navy px-3 text-[13px] font-semibold text-white hover:bg-[#254c70]">Atur pelaksana</Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {kelola && (
          <section className="rounded-xl border border-garis bg-panel p-5 shadow-panel">
            <h2 className="mb-4 text-lg font-bold">Impor Instrumen</h2>
            <FormImporKatalog />
          </section>
        )}
      </div>
    </div>
  );
}

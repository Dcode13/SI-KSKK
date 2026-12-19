import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { Home } from "lucide-react";
import { RingkasNilaiOpd } from "@/components/kskk/ringkas-nilai";
import { requireUser } from "@/core/auth/saat-ini";
import { dataPeringkatSendiri } from "@/modules/penilaian";
import { halamanRencanaAksi, nilaiDariLangkah } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Nilai OPD" };

export default async function HalamanNilai() {
  const data = await halamanRencanaAksi();
  const jejak = (
    <nav aria-label="Jejak" className="flex flex-wrap items-center gap-2 text-sm">
      <Link href="/beranda" className="inline-flex items-center gap-1.5 font-semibold text-navy-7 hover:underline"><Home className="size-4" aria-hidden="true" /> Beranda</Link>
      <span className="text-redup">›</span>
      <span className="font-bold">Nilai OPD</span>
    </nav>
  );
  if (!data.periode) return <div className="space-y-5">{jejak}<BannerHalaman judul="Nilai OPD" /><div className="rounded-xl border border-garis bg-panel p-6 text-sm shadow-panel">Belum ada periode yang berjalan.</div></div>;

  const { hasil } = nilaiDariLangkah(data.langkah, data.hariIni);
  const peringkat = await dataPeringkatSendiri(await requireUser(), data.hariIni);

  return (
    <div className="space-y-5">
      {jejak}
      <BannerHalaman judul="Nilai OPD" />
      <RingkasNilaiOpd
        hasil={hasil}
        peringkat={peringkat}
        judul={`Capaian nilai KSKK ${data.opdNama ?? ""} · tahun kerja ${data.periode.tahun}`}
        namaDimensi={Object.fromEntries(data.dimensi.map((d) => [d.no, d.nama]))}
        langkah={Object.fromEntries(data.langkah.map((l) => [l.kunci, { kode: l.kode, langkah: l.langkah }]))}
      />
      <Link href={"/rencana-aksi" as Route} className="inline-flex text-sm font-semibold text-navy-7 hover:underline">Buka Rencana aksi untuk mengisi dan mengirim langkah →</Link>
    </div>
  );
}

import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { notFound } from "next/navigation";
import { DAFTAR_PELAKSANA, LABEL_PELAKSANA, URAIAN_PELAKSANA } from "@/modules/master";
import { FormPelaksana, halamanPelaksana, LencanaKatalog } from "@/modules/master/ui";

export const metadata: Metadata = { title: "Pelaksana langkah" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function HalamanPelaksana({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const diminta = Number((await searchParams).dimensi);
  const dimensiNo = diminta >= 1 && diminta <= 9 ? diminta : 1;
  const data = await halamanPelaksana(id, dimensiNo);
  if (!data) notFound();
  const { versi, dimensi, subbab, langkah, opd, bolehUbah } = data;
  const dim = dimensi.find((d) => d.no === dimensiNo)!;
  const totalBelum = dimensi.reduce((s, d) => s + d.belum, 0);

  return (
    <div className="space-y-5">
      <Link href={`/master/katalog/${id}` as Route} className="inline-flex text-sm font-semibold text-navy-7 hover:underline">← {versi.nama}</Link>
      <BannerHalaman judul="Pelaksana langkah" label={versi.nama}>
        <p className="max-w-4xl">
          <LencanaKatalog status={versi.status} />{" "}
          Tetapkan siapa yang wajib melaksanakan setiap langkah. Daftar langkah di menu Rencana aksi OPD langsung mengikuti pengaturan ini.
          Setiap langkah punya <b>usulan</b> dari kolom Penanggung Jawab Pedoman Teknis KSKK; tombol &quot;Terapkan usulan Pedoman&quot; mengisinya
          untuk langkah yang belum ditentukan, lalu periksa dan simpan per dimensi.
          {totalBelum > 0 ? <> Masih <b className="text-bahaya">{totalBelum} langkah</b> belum ditentukan.</> : " Semua langkah sudah ditentukan."}
        </p>
      </BannerHalaman>

      <dl className="grid gap-2 rounded-xl border border-garis bg-panel p-4 text-sm shadow-panel sm:grid-cols-2">
        {DAFTAR_PELAKSANA.map((p) => (
          <div key={p}>
            <dt className="font-bold">{LABEL_PELAKSANA[p]}</dt>
            <dd className="text-[13px] text-redup">{URAIAN_PELAKSANA[p]}</dd>
          </div>
        ))}
      </dl>

      {!bolehUbah && <p className="rounded-md bg-[#edf2f7] px-4 py-2 text-sm text-redup">Katalog arsip yang tidak dipakai periode aktif hanya bisa dilihat.</p>}

      <nav aria-label="Dimensi" className="flex flex-wrap gap-2">
        {dimensi.filter((d) => d.jumlah > 0).map((d) => (
          <Link
            key={d.no}
            href={`/master/katalog/${id}/pelaksana?dimensi=${d.no}` as Route}
            aria-current={d.no === dimensiNo ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-semibold ${d.no === dimensiNo ? "border-navy bg-navy text-white" : "border-garis-kuat bg-panel hover:bg-[#f1f5f8]"}`}
          >
            D{d.no}
            {d.belum > 0 ? <span className={`rounded px-1.5 text-[11px] font-bold ${d.no === dimensiNo ? "bg-white/20" : "bg-bahaya-1 text-bahaya"}`}>{d.belum}</span> : <span aria-label="lengkap">✓</span>}
          </Link>
        ))}
      </nav>

      <h2 className="text-xl font-bold">Dimensi {dim.no}. {dim.nama}</h2>
      <FormPelaksana key={dimensiNo} versiId={versi.id} dimensiNo={dimensiNo} subbab={subbab} langkah={langkah} opd={opd} bolehUbah={bolehUbah} />
    </div>
  );
}

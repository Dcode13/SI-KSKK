import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { Home, Landmark } from "lucide-react";
import { angkaNilai, LencanaKategori, KeteranganKategori, RingkasNilaiOpd, WARNA_KATEGORI } from "@/components/kskk/ringkas-nilai";
import { temaDimensi } from "@/components/kskk/tema-dimensi";
import { formatTanggal } from "@/core/lib/tanggal";
import type { Kategori } from "@/modules/penilaian";
import { halamanRekapNilai } from "@/modules/penilaian/ui";

export const metadata: Metadata = { title: "Rekap nilai KSKK" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function SelNilai({ n, k = null }: { n: number | null; k?: Kategori | null }) {
  return <span className={`inline-block min-w-11 rounded-md px-1.5 py-1 text-center text-[13px] font-bold ${k ? WARNA_KATEGORI[k] : n ? "text-tinta" : "text-redup"}`}>{angkaNilai(n)}</span>;
}

export default async function HalamanRekapNilai({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const opd = typeof sp.opd === "string" && UUID.test(sp.opd) ? sp.opd : null;
  const data = await halamanRekapNilai(opd);

  const jejak = (
    <nav aria-label="Jejak" className="flex flex-wrap items-center gap-2 text-sm">
      <Link href="/beranda" className="inline-flex items-center gap-1.5 font-semibold text-navy-7 hover:underline"><Home className="size-4" aria-hidden="true" /> Beranda</Link>
      <span className="text-redup">›</span>
      {data.periode && data.pilih ? <Link href="/rekap-nilai" className="font-semibold text-navy-7 hover:underline">Rekap nilai KSKK</Link> : <span className="font-bold">Rekap nilai KSKK</span>}
      {data.periode && data.pilih && (<><span className="text-redup">›</span><span className="font-bold">{data.pilih.nama}</span></>)}
    </nav>
  );
  if (!data.periode) return <div className="space-y-5">{jejak}<BannerHalaman judul="Rekap nilai KSKK" /><div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan.</div></div>;

  const namaDimensi = Object.fromEntries(data.dimensi.map((d) => [d.no, d.nama]));

  // Rincian satu OPD.
  if (data.pilih && data.langkahPilih) {
    return (
      <div className="space-y-5">
        {jejak}
        <BannerHalaman judul={data.pilih.nama} label="Rekap nilai KSKK" />
        <RingkasNilaiOpd
          hasil={data.pilih.hasil}
          judul={`Capaian nilai KSKK ${data.pilih.nama} · tahun kerja ${data.periode.tahun}${data.pilih.peringkat ? ` · peringkat ${data.pilih.peringkat}` : ""}`}
          namaDimensi={namaDimensi}
          langkah={data.langkahPilih}
        />
        <Link href="/rekap-nilai" className="inline-flex text-sm font-semibold text-navy-7 hover:underline">← Kembali ke rekap semua OPD</Link>
      </div>
    );
  }

  const dimensiTampil = data.dimensi.filter((d) => data.baris.some((b) => b.hasil.dimensi.some((x) => x.dimensiNo === d.no)));

  return (
    <div className="space-y-5">
      {jejak}
      <BannerHalaman judul="Rekap nilai KSKK" info={`Posisi ${formatTanggal(data.hariIni)}`} />

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className={`${panel} flex items-center gap-5 p-5`}>
          <span className="grid size-16 flex-none place-items-center rounded-2xl bg-linear-to-br from-[#3b82f6] to-[#1d4ed8] text-white shadow-md">
            <Landmark className="size-8" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-redup">Capaian nilai kabupaten</p>
            <p className="mt-1 flex flex-wrap items-center gap-3">
              <b className="text-[44px] font-extrabold leading-none text-judul">{angkaNilai(data.capaianKabupaten)}</b>
              <LencanaKategori k={data.kategoriKabupaten} />
            </p>
            <p className="mt-1.5 text-[13px] text-redup">Rata-rata capaian {data.baris.length} OPD. Rata-rata langkah yang sudah dinilai: <b>{angkaNilai(data.rataKabupaten)}</b> (dari {data.opdBernilai} OPD).</p>
          </div>
        </div>
        <div className={`${panel} p-5`}>
          <p className="text-sm font-semibold text-redup">Sebaran kategori OPD</p>
          <div className="mt-3 grid grid-cols-5 gap-2 text-center">
            {data.sebaran.map((s) => (
              <span key={s.kategori} className={`rounded-lg px-1 py-2 ${WARNA_KATEGORI[s.kategori]}`}>
                <b className="block text-2xl">{s.jumlah}</b>
                <span className="text-[11px] font-semibold leading-tight">{s.kategori}</span>
              </span>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-redup">{data.baris.filter((b) => !b.hasil.kategori).length} OPD belum berkategori. Kategori ditetapkan setelah semua dimensi OPD punya nilai.</p>
        </div>
      </section>

      <KeteranganKategori />

      <section>
        <h2 className="mb-2 text-base font-bold">Capaian kabupaten per dimensi</h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
          {data.dimensi.map((d) => {
            const tema = temaDimensi(d.no);
            const Ikon = tema.ikon;
            return (
              <li key={d.no} className={`rounded-xl border bg-linear-to-br from-white to-white p-3 shadow-panel ${tema.kartu}`}>
                <span className="flex items-center gap-2">
                  <span className={`grid size-8 place-items-center rounded-lg bg-linear-to-br text-white ${tema.petak}`}><Ikon className="size-4" aria-hidden="true" /></span>
                  <span className={`rounded px-1.5 text-[11px] font-bold ${tema.pil}`}>D{d.no}</span>
                </span>
                <b className="mt-2 block text-2xl font-extrabold text-judul">{angkaNilai(d.capaian)}</b>
                <span className="block truncate text-[11px] text-redup" title={d.nama}>{d.nama}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className={`${panel} overflow-x-auto`}>
        <table className="w-full min-w-[60rem] text-sm">
          <thead className="bg-cekung text-left text-[12px] text-redup">
            <tr>
              <th className="px-3 py-2.5 text-center font-semibold">#</th>
              <th className="px-3 py-2.5 font-semibold">Perangkat daerah</th>
              <th className="px-3 py-2.5 text-center font-semibold">Capaian</th>
              <th className="px-3 py-2.5 text-center font-semibold">Rata-rata dinilai</th>
              <th className="px-3 py-2.5 font-semibold">Kategori</th>
              {dimensiTampil.map((d) => <th key={d.no} className="px-1 py-2.5 text-center font-semibold" title={d.nama}>D{d.no}</th>)}
              <th className="px-2 py-2.5 text-center font-semibold" title="Isian terverifikasi">Terverifikasi</th>
              <th className="px-2 py-2.5 text-center font-semibold" title="Tidak dilaporkan, nilai 0">Tidak lapor</th>
              <th className="px-2 py-2.5 text-center font-semibold">Belum dihitung</th>
            </tr>
          </thead>
          <tbody>
            {data.baris.map((b) => (
              <tr key={b.opdId} className="border-t border-garis">
                <td className="px-3 py-2 text-center font-bold text-redup">{b.peringkat ?? "–"}</td>
                <td className="px-3 py-2">
                  <Link href={`/rekap-nilai?opd=${b.opdId}` as Route} className="font-semibold text-navy-7 hover:underline">{b.nama}</Link>
                </td>
                <td className="px-3 py-2 text-center"><b className="text-base text-judul">{angkaNilai(b.hasil.capaian)}</b></td>
                <td className="px-3 py-2 text-center">{angkaNilai(b.hasil.rata)}</td>
                <td className="px-3 py-2"><LencanaKategori k={b.hasil.kategori} kecil /></td>
                {dimensiTampil.map((d) => {
                  const x = b.hasil.dimensi.find((y) => y.dimensiNo === d.no);
                  return <td key={d.no} className="px-1 py-2 text-center">{x ? <SelNilai n={x.capaian} k={x.kategori} /> : <span className="text-[12px] text-redup">·</span>}</td>;
                })}
                <td className="px-2 py-2 text-center">{b.hasil.ringkas.terverifikasi}</td>
                <td className={`px-2 py-2 text-center ${b.hasil.ringkas.tidakDilaporkan ? "font-bold text-bahaya" : ""}`}>{b.hasil.ringkas.tidakDilaporkan}</td>
                <td className="px-2 py-2 text-center text-redup">{b.hasil.ringkas.belumDihitung}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-garis-kuat bg-cekung font-bold">
              <td className="px-3 py-2" />
              <td className="px-3 py-2">Rata-rata kabupaten</td>
              <td className="px-3 py-2 text-center text-base text-judul">{angkaNilai(data.capaianKabupaten)}</td>
              <td className="px-3 py-2 text-center">{angkaNilai(data.rataKabupaten)}</td>
              <td className="px-3 py-2"><LencanaKategori k={data.kategoriKabupaten} kecil /></td>
              {dimensiTampil.map((d) => <td key={d.no} className="px-1 py-2 text-center"><SelNilai n={d.capaian} /></td>)}
              <td colSpan={3} />
            </tr>
          </tbody>
        </table>
      </section>
      <p className="text-[12px] text-redup">
        Capaian menghitung semua langkah; yang belum dinilai bernilai 0, jadi angkanya naik sampai akhir tahun. Peringkat menurut
        capaian. Kategori diambil dari rata-rata langkah yang sudah dinilai. Tanda · berarti OPD tidak
        punya langkah di dimensi itu. Klik nama OPD untuk rincian nilai per dimensi dan per langkah.
      </p>
    </div>
  );
}

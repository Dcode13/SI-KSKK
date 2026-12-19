import type { Metadata, Route } from "next";
import Link from "next/link";
import { ArrowRight, Paperclip, Plus } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { adalahPeran, LABEL_PERAN } from "@/core/auth/peran";
import { formatTanggal } from "@/core/lib/tanggal";
import { LABEL_ARAHAN, LABEL_JEJAK_ARAHAN, type StatusArahan } from "@/modules/kendali";
import { FormArahan, FormTindakArahan, halamanArahan } from "@/modules/kendali/ui";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Arahan Ketua" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const WARNA: Record<StatusArahan, string> = { terbuka: "bg-[#fef3c7] text-waspada", dilaporkan: "bg-info-1 text-info", selesai: "bg-sukses-1 text-sukses", dibatalkan: "bg-[#eef2f7] text-redup" };
const TUTUP = "/arahan" as Route;

export default async function HalamanArahan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const data = await halamanArahan(await searchParams);
  if (!data.periode) return <div className="space-y-5"><BannerHalaman judul="Arahan Ketua" /><div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan.</div></div>;
  const { ketua, arahan, dibuka: a } = data;
  const perlu = arahan.filter((x) => x.perlu);
  const jalan = arahan.filter((x) => !x.perlu && (x.status === "terbuka" || x.status === "dilaporkan"));
  const akhir = arahan.filter((x) => x.status === "selesai" || x.status === "dibatalkan");
  const lewat = arahan.filter((x) => x.lewatTenggat).length;

  const daftar = (judul: string, isi: typeof perlu) =>
    isi.length > 0 && (
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-judul">{judul}</h2>
        <ul className="grid gap-2.5">
          {isi.map((x) => (
            <li key={x.id}>
              <Link href={`/arahan?buka=${x.id}` as Route} scroll={false} className={`${panel} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:border-[#9cb6d0] ${x.perlu ? "border-l-4 border-l-[#dc2626]" : ""}`}>
                <span className="min-w-0 flex-1 basis-72">
                  <span className={`block leading-snug text-judul ${x.perlu ? "font-extrabold" : "font-semibold"}`}>{x.judul}</span>
                  <span className="text-[13px] text-redup">{ketua && <b className="text-tinta">{x.penerima} · </b>}diberikan {x.dibuatPada}{x.dariBupati && " · dari keputusan Bupati"}</span>
                </span>
                <span className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold">
                  {x.status !== "selesai" && x.status !== "dibatalkan" && <span className={`rounded-md px-2 py-0.5 ${x.lewatTenggat ? "bg-bahaya-1 text-bahaya" : "bg-[#eef2f7] text-[#4a617c]"}`}>{x.lewatTenggat ? "Lewat tenggat " : "Tenggat "}{formatTanggal(x.tenggat)}</span>}
                  <span className={`rounded-md px-2 py-0.5 ${WARNA[x.status]}`}>{LABEL_ARAHAN[x.status]}</span>
                  <ArrowRight className="size-4 text-redup" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="space-y-6">
      <BannerHalaman judul={ketua ? "Arahan" : "Arahan Ketua"} info={lewat ? `${lewat} lewat tenggat` : perlu.length ? `${perlu.length} ${ketua ? "laporan menunggu" : "perlu dikerjakan"}` : "Tidak ada yang menunggu"}>
        {ketua ? "Tugas bertenggat untuk pelaksana. Penerima melapor, Anda yang menutup." : "Tugas dari Sekda selaku Ketua Tim. Kerjakan, lalu laporkan hasilnya. Sekda yang menutup."}
      </BannerHalaman>
      {ketua && <Link href={"/arahan?baru=1" as Route} scroll={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70]"><Plus className="size-5" aria-hidden="true" /> Beri arahan</Link>}
      {arahan.length === 0 && <p className={`${panel} p-6 text-sm text-redup`}>{ketua ? "Belum ada arahan. Klik Beri arahan, atau turunkan dari keputusan Bupati di Kotak masuk." : "Belum ada arahan untuk Anda."}</p>}
      {daftar(ketua ? "Laporan menunggu Anda periksa" : "Perlu dikerjakan", perlu)}
      {daftar(ketua ? "Sedang dikerjakan penerima" : "Sudah dilaporkan, menunggu Sekda", jalan)}
      {daftar("Selesai dan dibatalkan", akhir)}

      {a ? (
        <Popup key={a.id} tutupHref={TUTUP} judul={a.judul}>
          <p className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
            <span className={`rounded-md px-2 py-0.5 ${WARNA[a.status]}`}>{LABEL_ARAHAN[a.status]}</span>
            <span className={a.lewatTenggat ? "text-bahaya" : "text-redup"}>Tenggat {formatTanggal(a.tenggat)}{a.lewatTenggat && " (lewat)"}</span>
          </p>
          <h2 className="mt-2 text-[clamp(20px,2.6vw,26px)] font-extrabold leading-tight text-judul">{a.judul}</h2>
          <p className="mt-1 text-[13px] text-redup">Untuk <b className="text-tinta">{a.penerima}</b> · diberikan {a.dibuatPada}{a.dariBupati && " · menindaklanjuti keputusan Bupati"}</p>
          <p className="mt-4 whitespace-pre-line rounded-xl border border-[#cfe0fb] bg-[#f3f8ff] p-4 text-[15px]">{a.isi}</p>
          {a.rekomendasiId && <Link href={`/rekomendasi?buka=${a.rekomendasiId}` as Route} className="mt-2 inline-flex text-sm font-semibold text-navy-7 hover:underline">Lihat keputusan Bupati →</Link>}
          <h3 className="mt-5 text-sm font-bold text-judul">Perjalanan</h3>
          <ol className="mt-2 space-y-3 border-l-2 border-garis pl-4 text-sm">
            {data.jejak.map((j, i) => (
              <li key={i}>
                <p><b>{j.nama}</b> <span className="text-redup">({adalahPeran(j.peran) ? LABEL_PERAN[j.peran] : j.peran}) · {j.waktu}</span></p>
                <p>{LABEL_JEJAK_ARAHAN[j.aksi] ?? j.aksi}</p>
                {j.catatan && <p className="mt-1 whitespace-pre-line rounded-md bg-cekung px-3 py-2">{j.catatan}</p>}
                {j.berkas && <a href={`/api/berkas/${j.berkas.id}`} target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1.5 break-all font-semibold text-navy-7 underline"><Paperclip className="size-4 flex-none" aria-hidden="true" />{j.berkas.nama}</a>}
              </li>
            ))}
          </ol>
          {a.aksi.length > 0 &&
            (a.perlu ? (
              <div className="mt-5"><FormTindakArahan key={a.versi} id={a.id} versi={a.versi} aksi={a.aksi} judul={ketua ? "Periksa laporan" : "Laporkan hasil"} hariIni={data.hariIni} /></div>
            ) : (
              <details className="mt-5 text-sm">
                <summary className="cursor-pointer font-semibold text-navy-7">Batalkan arahan ini</summary>
                <div className="mt-3"><FormTindakArahan key={a.versi} id={a.id} versi={a.versi} aksi={a.aksi} judul="Batalkan arahan" hariIni={data.hariIni} /></div>
              </details>
            ))}
        </Popup>
      ) : data.formulir && (
        <Popup key={data.formulir.awal?.rekomendasiId ?? "baru"} tutupHref={TUTUP} judul="Beri arahan">
          <h2 className="mb-4 text-xl font-extrabold text-judul">Beri arahan</h2>
          <FormArahan penerima={data.formulir.penerima} awal={data.formulir.awal} hariIni={data.hariIni} />
        </Popup>
      )}
    </div>
  );
}

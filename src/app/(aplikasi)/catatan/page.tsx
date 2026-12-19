import type { ReactNode } from "react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { formatTanggal } from "@/core/lib/tanggal";
import { LABEL_MASALAH, WARNA_MASALAH, type TandaBaca } from "@/modules/koordinator";
import { halamanCatatan, TandaiDibaca } from "@/modules/koordinator/ui";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Catatan Koordinator" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";

function Baris({ href, tanda, judul, info, children }: { href: Route; tanda: TandaBaca; judul: string; info: string; children?: ReactNode }) {
  return (
    <li>
      <Link href={href} scroll={false} className={`${panel} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:border-[#9cb6d0] ${tanda ? "border-l-4 border-l-[#dc2626]" : ""}`}>
        <span className="min-w-0 flex-1 basis-72">
          <span className={`line-clamp-2 leading-snug text-judul ${tanda ? "font-extrabold" : "font-semibold"}`}>{judul}</span>
          <span className="text-[13px] text-redup">{info}</span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold">
          {tanda && <span className="rounded-full bg-[#dc2626] px-2 py-0.5 text-white">{tanda === "baru" ? "Baru" : "Diperbarui"}</span>}
          {children}
          <ArrowRight className="size-4 text-redup" aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}

export default async function HalamanCatatan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanCatatan();
  if (!data.periode) {
    return <div className="space-y-5"><BannerHalaman judul="Catatan Koordinator" /><div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan.</div></div>;
  }
  const { masalah, rekomendasi } = data;
  const baru = [...masalah, ...rekomendasi].filter((x) => x.tanda).length;
  const bagian = [
    { judul: "Masalah yang belum selesai", isi: masalah.filter((m) => m.status !== "selesai") },
    { judul: "Masalah yang sudah selesai", isi: masalah.filter((m) => m.status === "selesai") },
  ];
  const daftarMasalah = (b: (typeof bagian)[number]) =>
    b.isi.length > 0 && (
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-judul">{b.judul}</h2>
        <ul className="grid gap-2.5">
          {b.isi.map((m) => (
            <Baris key={m.id} href={`/catatan?buka=${m.id}` as Route} tanda={m.tanda} judul={m.judul} info={`Dimensi ${m.dimensiNo} · ${m.dibuatOleh}`}>
              {m.status !== "selesai" && m.tenggat && <span className={`rounded-md px-2 py-0.5 ${m.lewatTenggat ? "bg-bahaya-1 text-bahaya" : "bg-[#eef2f7] text-[#4a617c]"}`}>{m.lewatTenggat ? "Lewat tenggat " : "Tenggat "}{formatTanggal(m.tenggat)}</span>}
              <span className={`rounded-md px-2 py-0.5 ${WARNA_MASALAH[m.status]}`}>{LABEL_MASALAH[m.status]}</span>
            </Baris>
          ))}
        </ul>
      </section>
    );
  const m = masalah.find((x) => x.id === sp.buka);
  const r = rekomendasi.find((x) => x.id === sp.buka);

  return (
    <div className="space-y-6">
      <BannerHalaman judul="Catatan Koordinator" info={baru ? `${baru} belum dibaca` : "Semua sudah dibaca"}>
        Masalah yang melibatkan perangkat daerah Anda dan rekomendasi untuk langkah Anda, dari Koordinator Dimensi. Klik catatan untuk membacanya.
      </BannerHalaman>
      {masalah.length + rekomendasi.length === 0 && <p className={`${panel} p-6 text-sm text-redup`}>Belum ada catatan dari Koordinator Dimensi.</p>}
      {daftarMasalah(bagian[0]!)}
      {rekomendasi.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-judul">Rekomendasi</h2>
          <ul className="grid gap-2.5">
            {rekomendasi.map((x) => <Baris key={x.id} href={`/catatan?buka=${x.id}` as Route} tanda={x.tanda} judul={x.isi} info={`Langkah ${x.langkah} · ${x.nama}, ${x.waktu}`} />)}
          </ul>
        </section>
      )}
      {daftarMasalah(bagian[1]!)}

      {m && (
        <Popup key={m.id} tutupHref="/catatan" judul={m.judul}>
          <TandaiDibaca daftar={[{ jenis: "masalah", id: m.id, versi: m.versi }]} />
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-redup">
            <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${WARNA_MASALAH[m.status]}`}>{LABEL_MASALAH[m.status]}</span> Masalah · Dimensi {m.dimensiNo}
          </p>
          <h2 className="mt-2 text-[clamp(20px,2.6vw,26px)] font-extrabold leading-tight text-judul">{m.judul}</h2>
          <dl className="mt-4 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[11em_minmax(0,1fr)]">
            <dt className="text-redup">Penyebab</dt><dd className="whitespace-pre-line">{m.penyebab}</dd>
            <dt className="text-redup">Tindak lanjut</dt><dd className="whitespace-pre-line font-semibold">{m.tindakLanjut ?? "Belum ditentukan"}</dd>
            <dt className="text-redup">Penanggung jawab</dt><dd>{m.penanggungJawab ?? "Belum ditentukan"}</dd>
            <dt className="text-redup">Tenggat</dt><dd className={m.lewatTenggat ? "font-bold text-bahaya" : ""}>{m.tenggat ? formatTanggal(m.tenggat) : "Belum ditentukan"}{m.lewatTenggat && " (lewat)"}</dd>
            {m.status === "selesai" && m.hasil && (<><dt className="text-redup">Hasil penyelesaian</dt><dd className="whitespace-pre-line font-semibold">{m.hasil}</dd></>)}
            <dt className="text-redup">Dicatat</dt><dd>{m.dibuatPada} oleh {m.dibuatOleh}</dd>
          </dl>
        </Popup>
      )}
      {r && (
        <Popup key={r.id} tutupHref="/catatan" judul="Rekomendasi">
          <TandaiDibaca daftar={[{ jenis: "rekomendasi", id: r.id, versi: r.versi }]} />
          <p className="text-[13px] text-redup">Rekomendasi · Dimensi {r.dimensiNo}</p>
          <h2 className="mt-2 text-xl font-extrabold leading-tight text-judul">{r.langkah}</h2>
          <p className="mt-4 whitespace-pre-line rounded-xl border border-[#cfe0fb] bg-[#f3f8ff] p-4">{r.isi}</p>
          <p className="mt-2 text-[13px] text-redup">{r.nama} · {r.waktu}</p>
          {r.href && <Link href={r.href as Route} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70]">Buka langkahnya <ArrowRight className="size-4" aria-hidden="true" /></Link>}
        </Popup>
      )}
    </div>
  );
}

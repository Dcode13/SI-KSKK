import type { Metadata, Route } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, ClipboardX, Clock, MessageSquareText, TrendingDown } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { angkaNilai, LencanaKategori } from "@/components/kskk/ringkas-nilai";
import { temaDimensi } from "@/components/kskk/tema-dimensi";
import { formatTanggal } from "@/core/lib/tanggal";
import { BannerArahan } from "@/modules/kendali/ui";
import { LABEL_SEBAB, NILAI_BERMASALAH, NILAI_DIMENSI_RENDAH, type Sebab } from "@/modules/koordinator";
import { DaftarPembaca, DaftarRekomendasi, FormRekomendasi, halamanPantauan, type IsianPantau } from "@/modules/koordinator/ui";
import { LABEL_STATUS } from "@/modules/penilaian";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Pantauan dimensi" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const WARNA_SEBAB: Record<Sebab, string> = {
  lewat: "bg-bahaya-1 text-bahaya",
  dikembalikan: "bg-[#fef3c7] text-waspada",
  nilai_rendah: "bg-[#ffedd5] text-[#9a3412]",
};

function Sebabnya({ sebab }: { sebab: readonly Sebab[] }) {
  return sebab.map((s) => <span key={s} className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[12px] font-bold ${WARNA_SEBAB[s]}`}>{LABEL_SEBAB[s]}</span>);
}

type DataPantau = Exclude<Awaited<ReturnType<typeof halamanPantauan>>, { periode: null }>;

function IsiPopup({ x, dimensi, pembaca }: { x: IsianPantau; dimensi: number; pembaca: DataPantau["pembaca"] }) {
  const i = x.isian;
  return (
    <>
      <p className="text-[13px] text-redup">{x.opdNama} · Dimensi {dimensi}{x.kejadianLabel ? ` · ${x.kejadianLabel}` : ""}</p>
      <h2 className="mt-1 text-[clamp(20px,2.6vw,26px)] font-extrabold leading-tight text-judul">{x.kode ? `${x.kode}. ` : ""}{x.langkah}</h2>
      <p className="mt-2 flex flex-wrap gap-1.5">
        <Sebabnya sebab={x.sebab} />
        {x.khusus && <span className="rounded-md bg-[#eef2f7] px-2 py-0.5 text-[12px] font-bold text-[#4a617c]">Kegiatan khusus · pemantauan</span>}
      </p>
      <dl className="mt-4 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[11em_minmax(0,1fr)]">
        <dt className="text-redup">Status</dt><dd className="font-semibold">{i ? LABEL_STATUS[i.status] : "Belum diisi"}</dd>
        <dt className="text-redup">Batas waktu</dt><dd>{x.batas ? <b>{formatTanggal(x.batas)}</b> : (x.batasTeks ?? "–")}</dd>
        <dt className="text-redup">Tanggal realisasi</dt><dd>{i?.tglRealisasi ? formatTanggal(i.tglRealisasi) : "–"}</dd>
        <dt className="text-redup">Target ketepatan</dt><dd className="whitespace-pre-line">{x.target ?? "–"}</dd>
        {i?.hasil && (<><dt className="text-redup">Nilai langkah</dt><dd><b>{angkaNilai(i.hasil.nilai)}</b> <span className="text-redup">(kecepatan {i.hasil.kecepatan ?? "–"}, ketepatan {i.hasil.ketepatan ?? "–"})</span></dd></>)}
        {i?.status === "dikembalikan" && i.catatanKembali && (<><dt className="text-redup">Catatan pengembalian</dt><dd className="whitespace-pre-line">{i.catatanKembali}</dd></>)}
        {i?.keterangan && (<><dt className="text-redup">Keterangan OPD</dt><dd className="whitespace-pre-line">{i.keterangan}</dd></>)}
        <dt className="text-redup">Bukti</dt>
        <dd>
          {i?.bukti.length ? (
            <ul className="space-y-1">
              {i.bukti.map((b) => <li key={b.slot}><a href={`/api/berkas/${b.berkasId}`} target="_blank" rel="noopener" className="break-all text-navy-7 underline">{b.nama}</a></li>)}
            </ul>
          ) : "Belum ada dokumen"}
        </dd>
      </dl>
      <DaftarRekomendasi daftar={x.rekomendasi} />
      {pembaca.length > 0 && (
        <details className="mt-2 text-[13px]">
          <summary className="cursor-pointer font-semibold text-navy-7">Siapa yang sudah membaca</summary>
          <ul className="mt-2 space-y-2">
            {pembaca.map((p) => <li key={p.rekomendasi.id}><p className="truncate text-redup">“{p.rekomendasi.isi}”</p><DaftarPembaca pembaca={p.pembaca} /></li>)}
          </ul>
        </details>
      )}
      <FormRekomendasi opdId={x.opdId} kunci={x.kunci} />
      <div className="mt-5 border-t border-garis pt-4">
        <Link
          href={(x.masalahId ? `/masalah?dimensi=${dimensi}&buka=${x.masalahId}` : `/masalah?dimensi=${dimensi}&asal=${encodeURIComponent(x.alamat)}`) as Route}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-garis-kuat px-4 text-sm font-semibold hover:bg-cekung"
        >
          <AlertTriangle className="size-4 text-waspada" aria-hidden="true" /> {x.masalahId ? "Buka masalah di register" : "Catat di register masalah"}
        </Link>
      </div>
    </>
  );
}

export default async function HalamanPantauan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const data = await halamanPantauan(await searchParams);
  if (!data.periode) {
    return <div className="space-y-5"><BannerHalaman judul="Pantauan dimensi" /><div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan.</div></div>;
  }
  const { dimensi, jumlah, opdPilih, tampil, buka } = data;
  const tema = temaDimensi(dimensi.no);
  const Ikon = tema.ikon;
  const dasar = `/pantauan?dimensi=${dimensi.no}${opdPilih ? `&opd=${opdPilih.id}` : ""}`;
  const kartu = [
    { ikon: ClipboardX, label: "Lewat batas", isi: jumlah.lewat, warna: "text-bahaya bg-bahaya-1" },
    { ikon: Clock, label: "Dikembalikan", isi: jumlah.dikembalikan, warna: "text-waspada bg-[#fef3c7]" },
    { ikon: TrendingDown, label: `Nilai di bawah ${NILAI_BERMASALAH}`, isi: jumlah.nilaiRendah, warna: "text-[#9a3412] bg-[#ffedd5]" },
  ];

  return (
    <div className="space-y-5">
      {data.cakupan.length > 1 && (
        <nav aria-label="Dimensi" className="flex flex-wrap gap-2">
          {data.cakupan.map((d) => (
            <Link key={d.no} href={`/pantauan?dimensi=${d.no}` as Route} aria-current={d.no === dimensi.no ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold ${d.no === dimensi.no ? "border-navy bg-navy text-white" : "border-garis-kuat bg-panel hover:bg-cekung"}`}>
              Dimensi {d.no}. {d.nama}
            </Link>
          ))}
        </nav>
      )}
      <BannerHalaman judul={dimensi.nama} label={`Pantauan dimensi · Dimensi ${dimensi.no}`} ikon={<Ikon className="size-8" aria-hidden="true" />} petak={tema.petak} info={`${jumlah.bermasalah} langkah bermasalah`} />

      <BannerArahan />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className={`${panel} p-4`}>
          <p className="text-[13px] font-semibold text-redup">Capaian nilai dimensi</p>
          <b className="block text-3xl font-extrabold text-judul">{angkaNilai(data.capaianDimensi)}</b>
          <span className="text-[12px] text-redup">Rata-rata yang sudah dinilai: <b>{angkaNilai(data.nilaiDimensi)}</b></span>
        </div>
        {kartu.map((k) => (
          <div key={k.label} className={`${panel} flex items-center gap-3 p-4`}>
            <span className={`grid size-12 flex-none place-items-center rounded-xl ${k.warna}`}><k.ikon className="size-6" aria-hidden="true" /></span>
            <span><b className="block text-2xl font-extrabold leading-tight text-judul">{k.isi}</b><span className="text-[13px] text-redup">{k.label}</span></span>
          </div>
        ))}
        <Link href={`/masalah?dimensi=${dimensi.no}` as Route} className={`${panel} flex items-center gap-3 p-4 hover:border-[#9cb6d0]`}>
          <span className="grid size-12 flex-none place-items-center rounded-xl bg-info-1 text-info"><AlertTriangle className="size-6" aria-hidden="true" /></span>
          <span><b className="block text-2xl font-extrabold leading-tight text-judul">{jumlah.masalahTerbuka}</b><span className="text-[13px] text-redup">Masalah belum selesai</span></span>
        </Link>
      </section>

      {data.terbanyak.length > 0 && !opdPilih && (
        <section className={`${panel} p-5`}>
          <h2 className="text-base font-bold text-judul">Langkah yang paling banyak bermasalah</h2>
          <ol className="mt-2 space-y-1.5 text-sm">
            {data.terbanyak.map((t, i) => <li key={i} className="flex gap-3"><b className="w-16 flex-none text-bahaya">{t.jumlah} isian</b><span>{t.kode ? `${t.kode}. ` : ""}{t.langkah}</span></li>)}
          </ol>
        </section>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-extrabold text-judul">{opdPilih ? `Semua langkah ${opdPilih.nama}` : "Langkah yang perlu perhatian"}</h2>
          {opdPilih && <Link href={`/pantauan?dimensi=${dimensi.no}` as Route} className="text-sm font-semibold text-navy-7 hover:underline">← Semua perangkat daerah</Link>}
        </div>
        {tampil.length === 0 ? (
          <p className={`${panel} p-5 text-sm text-redup`}>Tidak ada langkah yang lewat batas, dikembalikan, atau bernilai rendah di dimensi ini. Pilih perangkat daerah di bawah untuk melihat semua langkahnya.</p>
        ) : (
          <ul className="grid gap-2.5">
            {tampil.map((x) => (
              <li key={x.alamat}>
                <Link href={`${dasar}&buka=${encodeURIComponent(x.alamat)}` as Route} scroll={false} className={`${panel} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:border-[#9cb6d0]`}>
                  <span className="min-w-0 flex-1 basis-72">
                    <b className="block leading-snug text-judul">{x.kode ? `${x.kode}. ` : ""}{x.langkah}</b>
                    <span className="text-[13px] text-redup">
                      {!opdPilih && <>{x.opdNama} · </>}{x.kejadianLabel && `${x.kejadianLabel} · `}{x.batas ? <>batas <b className="text-oranye-7">{formatTanggal(x.batas)}</b></> : "tanpa tanggal batas"}{x.khusus && " · kegiatan khusus"}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <Sebabnya sebab={x.sebab} />
                    {x.sebab.length === 0 && <span className="rounded-md bg-[#eef2f7] px-2 py-0.5 text-[12px] font-bold text-[#4a617c]">{x.isian ? LABEL_STATUS[x.isian.status] : "Belum diisi"}</span>}
                    {x.rekomendasi.length > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-[#dbeafe] px-2 py-0.5 text-[12px] font-bold text-[#1d4ed8]"><MessageSquareText className="size-3.5" aria-hidden="true" /> {x.rekomendasi.length}</span>}
                    {x.masalahId && <span className="rounded-md bg-info-1 px-2 py-0.5 text-[12px] font-bold text-info">Di register</span>}
                    <ArrowRight className="size-4 text-redup" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!opdPilih && (
        <section className={`${panel} overflow-x-auto`}>
          <h2 className="px-4 pt-4 text-base font-bold text-judul">Keadaan tiap perangkat daerah</h2>
          <p className="px-4 pb-3 text-[13px] text-redup">Klik nama untuk melihat semua langkahnya dan menulis rekomendasi.</p>
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="bg-cekung text-left text-[13px] text-redup">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Perangkat daerah</th>
                <th className="px-3 py-2.5 text-center font-semibold">Capaian</th>
                <th className="px-3 py-2.5 text-center font-semibold">Rata-rata dinilai</th>
                <th className="px-3 py-2.5 font-semibold">Kategori</th>
                <th className="px-3 py-2.5 text-center font-semibold">Bermasalah</th>
                <th className="px-3 py-2.5 text-center font-semibold">Diproses Tim</th>
                <th className="px-3 py-2.5 text-center font-semibold">Terverifikasi</th>
              </tr>
            </thead>
            <tbody>
              {data.perOpd.map((o) => (
                <tr key={o.id} className="border-t border-garis">
                  <td className="px-4 py-2"><Link href={`/pantauan?dimensi=${dimensi.no}&opd=${o.id}` as Route} className="font-semibold text-navy-7 hover:underline">{o.nama}</Link></td>
                  <td className="px-3 py-2 text-center font-bold">{angkaNilai(o.capaian)}</td>
                  <td className="px-3 py-2 text-center">{angkaNilai(o.nilai)}</td>
                  <td className="px-3 py-2"><LencanaKategori k={o.kategori} kecil />{o.rendah && <span className="ml-2 text-[12px] font-bold text-bahaya">di bawah {NILAI_DIMENSI_RENDAH}</span>}</td>
                  <td className={`px-3 py-2 text-center ${o.bermasalah ? "font-bold text-bahaya" : "text-redup"}`}>{o.bermasalah}</td>
                  <td className="px-3 py-2 text-center">{o.diproses}</td>
                  <td className="px-3 py-2 text-center">{o.terverifikasi} <span className="text-redup">dari {o.jumlah}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {buka && (
        <Popup key={buka.alamat} tutupHref={dasar as Route} judul={buka.langkah}>
          <IsiPopup x={buka} dimensi={dimensi.no} pembaca={data.pembaca} />
        </Popup>
      )}
    </div>
  );
}

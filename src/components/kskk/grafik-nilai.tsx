import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Star, TrendingUp, Trophy } from "lucide-react";
import type { HasilNilaiOpd, Kategori, KemajuanIsian } from "@/modules/penilaian";
import { jalurMonoton, ruasTerisi } from "./kurva";
import { angkaNilai, KeteranganKategori, LencanaKategori, TITIK_KATEGORI } from "./ringkas-nilai";
import { temaDimensi } from "./tema-dimensi";

// Grafik penilaian satu OPD di Beranda (desain pengguna, 19 Des 2026; keputusan 0007). Angka
// utamanya capaian; rata-rata langkah yang sudah dinilai menjadi pembanding. Warna selalu disertai nama dan angkanya.

const panel = "rounded-2xl border border-garis bg-panel shadow-panel";

export type { KemajuanIsian };
const BAGIAN: { kunci: keyof KemajuanIsian; label: string; isi: string; warna: string }[] = [
  { kunci: "terverifikasi", label: "Sudah dinilai", isi: "Ditetapkan Sekretaris Tim", warna: "#15803d" },
  { kunci: "diproses", label: "Diproses Tim", isi: "Menunggu pemeriksaan atau penetapan", warna: "#2563eb" },
  { kunci: "dikembalikan", label: "Perlu diperbaiki", isi: "Dikembalikan Sekretariat", warna: "#d97706" },
  { kunci: "tidakDilaporkan", label: "Tidak dilaporkan", isi: "Lewat batas lebih dari 7 hari, nilai 0", warna: "#b91c1c" },
  { kunci: "belum", label: "Belum dikirim", isi: "Masih dalam waktunya", warna: "#cbd5e1" },
];

const SUMBU = [100, 75, 50, 25, 0];
/** Busur 270 derajat berjari-jari 84 di kotak 200 x 200. */
const BUSUR = "M40.6,159.4 A84,84 0 1 1 159.4,159.4";

/** Busur kemajuan dengan isi di tengahnya. `bagian` 0–1. */
export function Busur({ bagian, children }: { bagian: number; children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-52">
      <svg viewBox="0 0 200 178" className="w-full" aria-hidden="true">
        <defs>
          <linearGradient id="busur-nilai" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#15803d" /><stop offset="1" stopColor="#84cc16" /></linearGradient>
        </defs>
        <path d={BUSUR} fill="none" stroke="#dcebe2" strokeWidth="15" strokeLinecap="round" />
        {bagian > 0 && <path d={BUSUR} fill="none" stroke="url(#busur-nilai)" strokeWidth="15" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.min(1, bagian) * 100} 200`} />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">{children}</div>
    </div>
  );
}

/** Garis nilai per dimensi. Titik dan label memakai HTML supaya tidak ikut melar saat grafik melebar. */
function GarisDimensi({ deret }: { deret: { no: number; nama: string; capaian: number; rata: number | null; kategoriRata: Kategori | null; dihitung: number; semua: number }[] }) {
  const x = (i: number) => ((i + 0.5) / deret.length) * 100;
  const garis = deret.map((d, i) => ({ x: x(i), y: 100 - d.capaian }));
  const ruasRata = ruasTerisi(deret.map((d) => ({ nilai: d.rata }))).map((r) => r.map((p) => ({ x: x(p.i), y: 100 - p.nilai })));
  return (
    <div className="mt-9 grid grid-cols-[2.25rem_minmax(0,1fr)]">
      <div className="relative h-64" aria-hidden="true">
        {SUMBU.map((n) => <span key={n} className="absolute right-3 -translate-y-1/2 text-[12px] font-semibold text-redup" style={{ top: `${100 - n}%` }}>{n}</span>)}
      </div>
      <div>
        <div className="relative h-64 border-b border-l border-[#cbd5e1]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <defs><linearGradient id="isi-nilai" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#17406b" stopOpacity="0.22" /><stop offset="1" stopColor="#17406b" stopOpacity="0.02" /></linearGradient></defs>
            {SUMBU.slice(0, -1).map((n) => <line key={n} x1="0" x2="100" y1={100 - n} y2={100 - n} stroke="#e8edf3" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            {deret.map((d, i) => <line key={d.no} x1={x(i)} x2={x(i)} y1="0" y2="100" stroke="#eef2f7" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            {ruasRata.filter((r) => r.length > 1).map((r, i) => (
              <path key={i} d={jalurMonoton(r)} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            ))}
            {garis.length > 1 && (
              <>
                <path d={`${jalurMonoton(garis)}L${garis.at(-1)!.x},100L${garis[0]!.x},100Z`} fill="url(#isi-nilai)" />
                <path d={jalurMonoton(garis)} fill="none" stroke="#17406b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </>
            )}
          </svg>
          {deret.map((d, i) => (
            <Link
              key={d.no}
              href="/nilai"
              aria-label={`Dimensi ${d.no} ${d.nama}: capaian ${angkaNilai(d.capaian)}, rata-rata yang sudah dinilai ${angkaNilai(d.rata)}, ${d.dihitung} dari ${d.semua} langkah dinilai`}
              className="group absolute inset-y-0 -translate-x-1/2 rounded-md hover:bg-[#2563eb]/5"
              style={{ left: `${x(i)}%`, width: `${100 / deret.length}%` }}
            >
              {d.rata !== null && Math.abs(d.rata - d.capaian) > 0.5 && (
                <span className={`absolute left-1/2 size-3 -translate-1/2 rounded-full ring-2 ring-white outline outline-black/20 ${d.kategoriRata ? TITIK_KATEGORI[d.kategoriRata] : ""}`} style={{ top: `${100 - d.rata}%` }} />
              )}
              <span className="absolute left-1/2" style={{ top: `${100 - d.capaian}%` }}>
                <span className="absolute size-3 -translate-1/2 rounded-full bg-[#17406b] ring-2 ring-white" />
                <span className="absolute bottom-3 -translate-x-1/2 rounded-full bg-[#17406b] px-2 py-0.5 text-[12px] font-bold leading-tight text-white">{angkaNilai(d.capaian)}</span>
              </span>
              <span className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden w-max max-w-60 -translate-1/2 rounded-lg bg-navy px-3 py-2 text-[12px] leading-snug text-white shadow-lg group-hover:block group-focus-visible:block">
                <b>D{d.no}. {d.nama}</b><br />
                Capaian {angkaNilai(d.capaian)}<br />
                Rata-rata yang sudah dinilai {angkaNilai(d.rata)}{d.kategoriRata && ` (${d.kategoriRata})`}<br />
                {d.dihitung} dari {d.semua} langkah dinilai
              </span>
            </Link>
          ))}
        </div>
        <ol className="mt-3 grid" style={{ gridTemplateColumns: `repeat(${deret.length}, minmax(0, 1fr))` }} aria-hidden="true">
          {deret.map((d) => (
            <li key={d.no} className="px-1 text-center text-[12px] leading-tight text-redup">
              <b className="block text-tinta">D{d.no}</b><span className="mt-0.5 hidden md:line-clamp-2">{d.nama}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Satu batang bertumpuk: berapa isian di tiap status. */
export function StripKemajuan({ kemajuan, keterangan }: { kemajuan: KemajuanIsian; keterangan: string }) {
  const total = Object.values(kemajuan).reduce((a, b) => a + b, 0);
  return (
    <figure className={`${panel} mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4`}>
      <figcaption className="text-sm"><b className="text-judul">Kemajuan isian</b> <span className="text-redup">· {total.toLocaleString("id-ID")} {keterangan}</span></figcaption>
      <div className="flex h-4 min-w-60 flex-1 gap-0.5" aria-hidden="true">
        {BAGIAN.filter((b) => kemajuan[b.kunci] > 0).map((b) => (
          <span key={b.kunci} title={`${b.label}: ${kemajuan[b.kunci]}`} className="h-full min-w-1.5 first:rounded-l last:rounded-r" style={{ width: `${(kemajuan[b.kunci] / total) * 100}%`, backgroundColor: b.warna }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
        {BAGIAN.map((b) => (
          <li key={b.kunci} title={b.isi} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ backgroundColor: b.warna }} aria-hidden="true" />{b.label} <b className="tabular-nums text-judul">{kemajuan[b.kunci]}</b></li>
        ))}
      </ul>
    </figure>
  );
}

export function GrafikNilaiOpd({ opdNama, hasil, namaDimensi, kemajuan, peringkat }: { opdNama: string; peringkat: { peringkat: number | null; dari: number } | null; hasil: HasilNilaiOpd; namaDimensi: Record<number, string>; kemajuan: KemajuanIsian }) {
  const deret = hasil.dimensi.map((d) => ({ no: d.dimensiNo, nama: namaDimensi[d.dimensiNo] ?? "", capaian: d.capaian, rata: d.rata, kategoriRata: d.kategoriRata, dihitung: d.langkahDihitung, semua: d.langkahSemua }));
  const dihitung = deret.reduce((n, d) => n + d.dihitung, 0);
  const semua = deret.reduce((n, d) => n + d.semua, 0);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-judul"><BarChart3 className="size-6 text-[#2563eb]" aria-hidden="true" /> Penilaian {opdNama}</h2>
        <Link href="/nilai" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-garis bg-panel px-4 text-sm font-bold text-judul shadow-sm hover:shadow-md">Lihat rincian nilai <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
      <div className="grid gap-4 xl:grid-cols-[17rem_minmax(0,1fr)_21rem]">
        <div className={`${panel} relative overflow-hidden bg-linear-to-b from-[#eefaf2] to-white px-5 pt-5 pb-16 text-center`}>
          <Busur bagian={hasil.capaian / 100}>
            <span className="text-[12px] font-semibold text-redup">Capaian nilai</span>
            <b className="text-[46px] font-extrabold leading-none tracking-tight text-judul">{angkaNilai(hasil.capaian)}</b>
            {hasil.kategori ? <span className="mt-2"><LencanaKategori k={hasil.kategori} kecil /></span> : <span className="mt-1 text-[12px] text-redup">dari 100</span>}
          </Busur>
          {peringkat && (
            <p className="mt-1 flex items-center justify-center gap-3 text-left">
              <Trophy className="size-8 flex-none fill-[#fbbf24] text-[#d97706]" aria-hidden="true" />
              <span className="leading-tight"><span className="block text-[13px] text-redup">Peringkat</span><b className="text-lg text-judul">{peringkat.peringkat ?? "Belum ada"}</b> {peringkat.peringkat && <span className="text-[13px] text-redup">dari {peringkat.dari} OPD</span>}</span>
            </p>
          )}
          <p className="mt-3 text-[12px] text-redup">{dihitung} dari {semua} langkah dinilai, rata-ratanya <b className="text-tinta">{angkaNilai(hasil.rata)}</b></p>
          <svg aria-hidden="true" viewBox="0 0 272 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full">
            <path d="M0 35 C 60 10, 130 60, 272 12 L272 60 L0 60 Z" fill="#bbf7d0" opacity="0.55" />
            <path d="M0 48 C 80 25, 150 65, 272 32 L272 60 L0 60 Z" fill="#86efac" opacity="0.5" />
          </svg>
        </div>

        <figure className={`${panel} p-5`}>
          <figcaption className="flex items-start gap-3">
            <TrendingUp className="mt-0.5 size-6 flex-none text-[#2563eb]" aria-hidden="true" />
            <span className="flex-1"><span className="block text-base font-bold text-judul">Nilai per dimensi</span><span className="text-[13px] text-redup">Skala 0–100. Langkah yang belum dinilai bernilai 0.</span></span>
            <span className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-[13px] text-tinta">
              <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-[#17406b]" aria-hidden="true" /> Capaian</span>
              <span className="flex items-center gap-1.5"><span className="flex" aria-hidden="true">{Object.values(TITIK_KATEGORI).map((w) => <span key={w} className={`-mr-1 size-3 rounded-full ring-1 ring-white ${w}`} />)}</span>&nbsp;Rata-rata yang sudah dinilai, warna menurut kategori</span>
            </span>
          </figcaption>
          <GarisDimensi deret={deret} />
        </figure>

        <div className={`${panel} p-5`}>
          <h3 className="flex items-center gap-2.5 text-base font-bold text-judul"><Star className="size-5 fill-[#fbbf24] text-[#fbbf24]" aria-hidden="true" /> Ringkasan penilaian</h3>
          <ul className="mt-3 space-y-2.5">
            {deret.map((d) => {
              const tema = temaDimensi(d.no);
              return (
                <li key={d.no} className="grid grid-cols-[0.75rem_minmax(0,1fr)_3rem] items-center gap-x-3">
                  <span className={`size-3 rounded-full bg-linear-to-br ${tema.petak}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="flex justify-between gap-2 text-[13px]"><span className="truncate text-tinta">{d.nama}</span><span className="flex-none text-[12px] text-redup">{d.dihitung}/{d.semua}</span></span>
                    <span className="mt-1 block h-2 rounded-full bg-[#e8edf3]">{d.capaian > 0 && <span className={`block h-full min-w-1 rounded-full bg-linear-to-r ${tema.petak}`} style={{ width: `${d.capaian}%` }} />}</span>
                  </span>
                  <b className={`text-right tabular-nums ${d.capaian ? "text-judul" : "font-semibold text-redup"}`}>{angkaNilai(d.capaian)}</b>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[12px] text-redup">Angka kecil: langkah yang sudah dinilai dari seluruhnya.</p>
        </div>
      </div>

      <StripKemajuan kemajuan={kemajuan} keterangan="isian tahun ini" />
      <div className="mt-4"><KeteranganKategori catatan="Kategori OPD ditetapkan setelah semua dimensi punya nilai." /></div>
    </section>
  );
}

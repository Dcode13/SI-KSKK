"use client";

import Link from "next/link";
import type { Route } from "next";
import { useState } from "react";
import { ArrowRight, BarChart3, Building2, Layers, X } from "lucide-react";
import { Busur, StripKemajuan, type KemajuanIsian } from "./grafik-nilai";
import { angkaNilai, KeteranganKategori, LencanaKategori, TITIK_KATEGORI } from "./ringkas-nilai";
import { temaDimensi } from "./tema-dimensi";
import type { Kategori } from "@/modules/penilaian";

// Grafik penilaian kabupaten di Beranda Tim (keputusan 0007): capaian per OPD, bisa disaring per
// dimensi. Angkanya berasal dari dataRekapNilai, jadi sama dengan menu Rekap nilai OPD.

const panel = "rounded-2xl border border-garis bg-panel shadow-panel";
const SUMBU = [0, 25, 50, 75, 100];
const KOLOM = "grid grid-cols-[1.75rem_minmax(8rem,17rem)_minmax(0,1fr)_3rem] gap-3";

interface Skor { capaian: number; rata: number | null; kategoriRata: Kategori | null; dihitung: number; semua: number }
export interface DataGrafikKabupaten {
  capaian: number;
  rata: number | null;
  kategori: Kategori | null;
  opd: (Skor & { id: string; nama: string; dimensi: (Skor & { no: number })[] })[];
  dimensi: { no: number; nama: string; capaian: number; rata: number | null }[];
  kemajuan: KemajuanIsian;
}

export function GrafikKabupaten({ data }: { data: DataGrafikKabupaten }) {
  const [pilih, setPilih] = useState<number | null>(null);
  const dim = data.dimensi.find((d) => d.no === pilih) ?? null;
  const tema = dim ? temaDimensi(dim.no) : null;
  const baris = data.opd
    .flatMap((o) => {
      const s = dim ? o.dimensi.find((d) => d.no === dim.no) : o;
      return s ? [{ id: o.id, nama: o.nama, capaian: s.capaian, rata: s.rata, kategoriRata: s.kategoriRata, dihitung: s.dihitung, semua: s.semua }] : [];
    })
    .sort((a, b) => b.capaian - a.capaian || a.nama.localeCompare(b.nama));
  const peringkat = (n: number) => (n > 0 ? baris.filter((b) => b.capaian > n).length + 1 : null);
  const tanpa = data.opd.length - baris.length;
  const bernilai = data.opd.filter((o) => o.rata !== null).length;
  const dihitung = data.opd.reduce((n, o) => n + o.dihitung, 0);
  const semua = data.opd.reduce((n, o) => n + o.semua, 0);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-judul"><BarChart3 className="size-6 text-[#2563eb]" aria-hidden="true" /> Penilaian Kabupaten Gorontalo Utara</h2>
        <Link href="/rekap-nilai" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-garis bg-panel px-4 text-sm font-bold text-judul shadow-sm hover:shadow-md">Lihat rekap lengkap <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>

      <div className="grid gap-4 xl:grid-cols-[17rem_minmax(0,1fr)_22rem]">
        {/* 1. Capaian kabupaten */}
        <div className={`${panel} relative flex flex-col overflow-hidden bg-linear-to-b from-[#eefaf2] to-white px-5 pt-5 pb-20 text-center`}>
          <Busur bagian={data.capaian / 100}>
            <span className="text-[12px] font-semibold text-redup">Capaian kabupaten</span>
            <b className="text-[46px] font-extrabold leading-none tracking-tight text-judul">{angkaNilai(data.capaian)}</b>
            {data.kategori ? <span className="mt-2"><LencanaKategori k={data.kategori} kecil /></span> : <span className="mt-1 text-[12px] text-redup">dari 100</span>}
          </Busur>
          <dl className="mt-4 space-y-2.5 text-left text-sm">
            {[
              ["OPD sudah punya nilai", `${bernilai} dari ${data.opd.length}`],
              ["Langkah sudah dinilai", `${dihitung.toLocaleString("id-ID")} dari ${semua.toLocaleString("id-ID")}`],
              ["Rata-rata yang sudah dinilai", angkaNilai(data.rata)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 border-b border-garis pb-2"><dt className="text-[13px] text-redup">{k}</dt><dd className="flex-none font-bold text-judul">{v}</dd></div>
            ))}
          </dl>
          <svg aria-hidden="true" viewBox="0 0 272 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-14 w-full">
            <path d="M0 35 C 60 10, 130 60, 272 12 L272 60 L0 60 Z" fill="#bbf7d0" opacity="0.55" />
            <path d="M0 48 C 80 25, 150 65, 272 32 L272 60 L0 60 Z" fill="#86efac" opacity="0.5" />
          </svg>
        </div>

        {/* 2. Skor per OPD */}
        <figure className={`${panel} p-5`}>
          <figcaption className="flex flex-wrap items-start gap-3">
            <Building2 className="mt-0.5 size-6 flex-none text-[#2563eb]" aria-hidden="true" />
            <span className="flex-1 basis-52" aria-live="polite">
              <span className="block text-base font-bold text-judul">Skor per perangkat daerah</span>
              <span className="text-[13px] text-redup">{dim ? <>Capaian di <b className="text-tinta">Dimensi {dim.no}. {dim.nama}</b>{tanpa > 0 && `. ${tanpa} OPD tidak punya langkah di dimensi ini`}</> : "Capaian semua dimensi, tertinggi di atas. Klik dimensi di kanan untuk menyaring."}</span>
            </span>
            {dim && <button type="button" onClick={() => setPilih(null)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-garis-kuat px-3 text-[13px] font-semibold hover:bg-cekung"><X className="size-4" aria-hidden="true" /> Semua dimensi</button>}
            <span className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-[13px] text-tinta">
              <span className="flex items-center gap-1.5"><span className={`h-3 w-4 rounded-[3px] ${tema ? `bg-linear-to-r ${tema.petak}` : "bg-[#17406b]"}`} aria-hidden="true" /> Capaian</span>
              <span className="flex items-center gap-1.5"><span className="flex" aria-hidden="true">{Object.values(TITIK_KATEGORI).map((w) => <span key={w} className={`-mr-1 size-3 rounded-full ring-1 ring-white ${w}`} />)}</span>&nbsp;Rata-rata yang sudah dinilai, warna menurut kategori</span>
            </span>
          </figcaption>
          <div className="relative mt-4">
            <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${KOLOM}`}>
              <span /><span />
              <span className="relative mb-6">
                {SUMBU.map((x) => (
                  <span key={x} className="absolute inset-y-0 w-px bg-[#e8edf3]" style={{ left: `${x}%` }}><span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-[12px] text-redup">{x}</span></span>
                ))}
              </span>
            </div>
            <ol className="relative pb-7">
              {baris.map((b) => (
                <li key={b.id}>
                  <Link href={`/rekap-nilai?opd=${b.id}` as Route} className={`group relative ${KOLOM} min-h-8 items-center rounded-md hover:bg-[#2563eb]/5`}>
                    <span className={`text-right text-[13px] font-bold tabular-nums ${peringkat(b.capaian) ? "text-judul" : "text-redup"}`}>{peringkat(b.capaian) ?? "–"}</span>
                    <span className="truncate text-[13px] text-tinta">{b.nama}</span>
                    <span className="relative flex h-4 items-center">
                      {b.capaian > 0 && <span className={`h-4 flex-none rounded-r transition-[width] motion-reduce:transition-none ${tema ? `bg-linear-to-r ${tema.petak}` : "bg-[#17406b]"}`} style={{ width: `max(3px, ${b.capaian}%)` }} />}
                      {b.rata !== null && Math.abs(b.rata - b.capaian) > 0.5 && <span className={`absolute size-3 -translate-x-1/2 rounded-full ring-2 ring-white outline outline-black/20 ${b.kategoriRata ? TITIK_KATEGORI[b.kategoriRata] : ""}`} style={{ left: `${b.rata}%` }} />}
                    </span>
                    {/* Angka di kolom tetap: tidak tertutup titik rata-rata, dan mudah dibandingkan. */}
                    <b className={`text-right text-[13px] tabular-nums ${b.capaian > 0 ? "text-judul" : "font-semibold text-redup"}`}>{angkaNilai(b.capaian)}</b>
                    <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max max-w-80 -translate-x-1/2 rounded-lg bg-navy px-3 py-2 text-[12px] leading-snug text-white shadow-lg group-hover:block group-focus-visible:block">
                      <b>{b.nama}</b><br />
                      Capaian {angkaNilai(b.capaian)} · rata-rata yang sudah dinilai {angkaNilai(b.rata)}{b.kategoriRata && ` (${b.kategoriRata})`}<br />
                      {b.dihitung} dari {b.semua} langkah dinilai
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </figure>

        {/* 3. Capaian per dimensi, sekaligus penyaring */}
        <div className={`${panel} p-5`}>
          <h3 className="flex items-center gap-2.5 text-base font-bold text-judul"><Layers className="size-5 text-[#2563eb]" aria-hidden="true" /> Capaian per dimensi</h3>
          <p className="mt-0.5 text-[13px] text-redup">Rata-rata OPD yang punya langkah di dimensi itu</p>
          <ul className="mt-3 space-y-1">
            {data.dimensi.map((d) => {
              const t = temaDimensi(d.no);
              const nyala = d.no === pilih;
              return (
                <li key={d.no}>
                  <button type="button" aria-pressed={nyala} onClick={() => setPilih(nyala ? null : d.no)} className={`grid w-full grid-cols-[2rem_minmax(0,1fr)_3rem] items-center gap-x-3 rounded-lg px-2 py-1.5 text-left transition ${nyala ? "bg-[#eef5ff] ring-2 ring-[#3b82f655]" : "hover:bg-cekung"}`}>
                    <span className={`grid size-8 place-items-center rounded-lg bg-linear-to-br text-white ${t.petak}`}><t.ikon className="size-4" aria-hidden="true" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-tinta"><b className="text-redup">D{d.no}</b> {d.nama}</span>
                      <span className="mt-1 block h-2 rounded-full bg-[#e8edf3]">{d.capaian > 0 && <span className={`block h-full min-w-1 rounded-full bg-linear-to-r ${t.petak}`} style={{ width: `${d.capaian}%` }} />}</span>
                    </span>
                    <b className={`text-right tabular-nums ${d.capaian ? "text-judul" : "font-semibold text-redup"}`}>{angkaNilai(d.capaian)}</b>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <StripKemajuan kemajuan={data.kemajuan} keterangan={`isian dari ${data.opd.length} OPD`} />
      <div className="mt-4"><KeteranganKategori catatan="Kategori ditetapkan setelah semua dimensi punya nilai." /></div>
    </section>
  );
}

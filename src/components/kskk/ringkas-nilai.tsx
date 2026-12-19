import { Award, Info } from "lucide-react";
import type { HasilNilaiOpd, Kategori } from "@/modules/penilaian";
import { temaDimensi } from "./tema-dimensi";

// Ringkasan nilai KSKK satu OPD (dipakai halaman Nilai OPD dan rincian di Rekap nilai), supaya tampilannya sama.

/**
 * Warna resmi kategori kinerja KSKK (tabel keterangan dari pengguna, 19 Des 2026), dipakai semua menu.
 * Teks gelap pada hijau, kuning, dan merah muda: teks putih di sana terlalu pudar untuk dibaca.
 */
export const WARNA_KATEGORI: Record<Kategori, string> = {
  "Sangat Baik": "bg-kat-sb text-white",
  Baik: "bg-kat-b text-navy",
  Cukup: "bg-kat-c text-navy",
  Kurang: "bg-kat-k text-navy",
  "Sangat Kurang": "bg-kat-sk text-white",
};
/** Hanya warna latarnya, untuk titik di grafik. */
export const TITIK_KATEGORI: Record<Kategori, string> = { "Sangat Baik": "bg-kat-sb", Baik: "bg-kat-b", Cukup: "bg-kat-c", Kurang: "bg-kat-k", "Sangat Kurang": "bg-kat-sk" };

const KETERANGAN: [Kategori, string][] = [["Sangat Baik", "≥ 85"], ["Baik", "70 – 84"], ["Cukup", "55 – 69"], ["Kurang", "40 – 54"], ["Sangat Kurang", "< 40"]];

/** Keterangan kategori kinerja KSKK: nama, warna, dan rentang nilainya. */
export function KeteranganKategori({ catatan }: { catatan?: string }) {
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-garis bg-panel px-5 py-3.5 shadow-panel">
      <h3 className="text-sm font-bold text-judul">Kategori kinerja KSKK</h3>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
        {KETERANGAN.map(([k, n]) => (
          <li key={k} className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${WARNA_KATEGORI[k]}`}>{k}</span><span className="tabular-nums text-tinta">{n}</span></li>
        ))}
      </ul>
      {catatan && <p className="text-[12px] text-redup">{catatan}</p>}
    </section>
  );
}

export const angkaNilai = (n: number | null) => (n === null ? "–" : n.toLocaleString("id-ID", { maximumFractionDigits: 2 }));

export function LencanaKategori({ k, kecil = false }: { k: Kategori | null; kecil?: boolean }) {
  const ukuran = kecil ? "px-2 py-0.5 text-[12px]" : "px-3 py-1 text-sm";
  return k ? <span className={`rounded-full font-bold ${ukuran} ${WARNA_KATEGORI[k]}`}>{k}</span> : <span className={`rounded-full bg-[#edf2f7] font-bold text-redup ${ukuran}`}>Kategori belum ditetapkan</span>;
}

export function RingkasNilaiOpd({
  hasil,
  judul,
  namaDimensi,
  langkah,
  peringkat,
}: {
  hasil: HasilNilaiOpd;
  judul: string;
  namaDimensi: Record<number, string>;
  langkah: Record<string, { kode: string | null; langkah: string }>;
  peringkat?: { peringkat: number | null; dari: number } | null;
}) {
  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center gap-6 rounded-xl border border-garis bg-panel p-6 shadow-panel">
        <span className="grid size-20 flex-none place-items-center rounded-2xl bg-linear-to-br from-[#fbbf24] to-[#d97706] text-white shadow-md">
          <Award className="size-10" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-redup">{judul}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3">
            <b className="text-[52px] font-extrabold leading-none text-judul">{angkaNilai(hasil.capaian)}</b>
            <span className="text-sm font-semibold text-redup">capaian dari 100</span>
            <LencanaKategori k={hasil.kategori} />
          </p>
          <p className="mt-2 text-sm">
            Rata-rata langkah yang sudah dinilai: <b className="text-judul">{angkaNilai(hasil.rata)}</b>
            {peringkat && <> · Peringkat: <b className="text-judul">{peringkat.peringkat ? `${peringkat.peringkat} dari ${peringkat.dari} OPD` : "belum ada"}</b></>}
          </p>
          <p className="mt-1 text-[13px] text-redup">
            {hasil.ringkas.terverifikasi} isian terverifikasi ·{" "}
            <b className={hasil.ringkas.tidakDilaporkan ? "text-bahaya" : ""}>{hasil.ringkas.tidakDilaporkan} tidak dilaporkan (nilai 0)</b> · {hasil.ringkas.belumDihitung} belum dihitung
          </p>
        </div>
      </section>

      <div className="flex gap-3 rounded-xl border border-garis bg-panel px-4 py-3 text-sm shadow-panel">
        <Info className="mt-0.5 size-5 flex-none text-navy-7" aria-hidden="true" />
        <p className="max-w-5xl">
          <b>Cara menghitung.</b> Nilai langkah = (kecepatan + ketepatan) / 2, ditetapkan Sekretaris Tim. <b>Capaian nilai</b> menghitung semua
          langkah, dan yang belum dinilai bernilai 0. Jadi capaian mulai dari 0 dan naik setiap kali satu langkah dinilai. Capaian dimensi adalah
          rata-rata langkahnya; capaian OPD adalah rata-rata dimensinya. <b>Kategori</b> ditetapkan setelah semua dimensi punya nilai, dari rata-rata
          langkah yang sudah dinilai. Langkah yang belum dikirim lebih dari 7 hari setelah batas dinilai <b>0</b>. Langkah bersyarat (&quot;jika
          ada ...&quot;) baru dihitung bila dikirim. Kegiatan khusus OPD tidak dihitung.
        </p>
      </div>

      <KeteranganKategori />

      <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {hasil.dimensi.map((d) => {
          const tema = temaDimensi(d.dimensiNo);
          const Ikon = tema.ikon;
          const rinci = hasil.langkah.filter((l) => l.dimensiNo === d.dimensiNo && (l.rata !== null || l.tidakDilaporkan > 0));
          return (
            <li key={d.dimensiNo} className={`flex flex-col gap-3 rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel ${tema.kartu}`}>
              <div className="flex gap-4">
                <span className={`grid size-14 flex-none place-items-center rounded-2xl bg-linear-to-br text-white shadow-md ${tema.petak}`}>
                  <Ikon className="size-7" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${tema.pil}`}>Dimensi {d.dimensiNo}</span>
                  <b className="mt-1 block leading-tight text-judul">{namaDimensi[d.dimensiNo]}</b>
                </div>
                <b className="text-3xl font-extrabold text-judul">{angkaNilai(d.capaian)}</b>
              </div>
              <span className="h-2 overflow-hidden rounded-full bg-[#edf2f7]">
                <span className="block h-full rounded-full bg-navy-7" style={{ width: `${d.capaian}%` }} />
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="text-redup">{d.langkahDihitung} dari {d.langkahSemua} langkah dinilai · rata-rata <b>{angkaNilai(d.rata)}</b></span>
                {d.kategori && <LencanaKategori k={d.kategori} kecil />}
              </div>
              {rinci.length > 0 && (
                <details className="text-[13px]">
                  <summary className="cursor-pointer font-semibold text-navy-7">Rincian nilai langkah ({rinci.length})</summary>
                  <ul className="mt-2 space-y-1">
                    {rinci.map((l) => (
                      <li key={l.kunci} className="flex items-baseline gap-2">
                        <span className="min-w-0 flex-1">{langkah[l.kunci]?.kode ? `${langkah[l.kunci]!.kode}. ` : ""}{langkah[l.kunci]?.langkah}</span>
                        <b className="text-judul">{angkaNilai(l.rata)}</b>
                        {l.tidakDilaporkan > 0 && <span className="text-[11px] font-bold text-bahaya">tidak dilaporkan</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

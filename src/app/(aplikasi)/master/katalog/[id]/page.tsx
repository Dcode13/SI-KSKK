import type { Metadata, Route } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, Eye, FileText, Home, Target, UsersRound } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { temaDimensi, type TemaDimensi } from "@/components/kskk/tema-dimensi";
import { notFound } from "next/navigation";
import { requireUser } from "@/core/auth/saat-ini";
import { bolehKelola, dataPeriodeBerjalan, LABEL_JENIS_BATAS, LABEL_PELAKSANA, tanggalTenggat, uraianAturan, type JenisBatas } from "@/modules/master";
import { halamanDaftarKatalog, halamanKatalog, hapusKatalogAction, LencanaJenis, LencanaKatalog, TombolAksi, tetapkanKatalogAction } from "@/modules/master/ui";
import { IkonLangkah } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Rincian katalog" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const URUTAN_JENIS: JenisBatas[] = ["tanggal_ta", "relatif_peristiwa", "berkala", "berkelanjutan", "bersyarat", "belum_dipetakan"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const fmt = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${BULAN[m! - 1]} ${y}`; };

// Tiga tingkat, sama seperti Dokumen saya: kartu dimensi → kartu bagian → kartu langkah.

type Data = NonNullable<Awaited<ReturnType<typeof halamanKatalog>>>;
type Langkah = Data["langkah"][number];

const LAIN = "lain";
const belumJelas = (isi: readonly Langkah[]) => isi.filter((l) => l.jenis_batas === "belum_dipetakan").length;

/** Kartu dimensi atau bagian: petak ikon berwarna, pil, jumlah langkah, dan tanda bila ada batas yang belum jelas. */
function Kartu({ href, tema, label, judul, ikon, info, kurang }: { href: Route; tema: TemaDimensi; label: string; judul: string; ikon: React.ReactNode; info: string; kurang: number }) {
  return (
    <Link href={href} className={`group flex h-full gap-4 rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel transition hover:-translate-y-0.5 hover:shadow-lg ${tema.kartu}`}>
      <span className={`grid size-16 flex-none place-items-center rounded-2xl bg-linear-to-br text-white shadow-md ${tema.petak}`}>{ikon}</span>
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${tema.pil}`}>{label}</span>
        <b className="mt-1.5 text-[19px] font-extrabold leading-tight text-judul">{judul}</b>
        <span className="mt-1 text-[13px] text-redup">{info}</span>
        {kurang > 0 && <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-bahaya-1 px-2 py-0.5 text-[12px] font-bold text-bahaya"><AlertTriangle className="size-3.5" aria-hidden="true" /> {kurang} batas belum jelas</span>}
        <span className="mt-auto pt-3"><span className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${tema.tombol}`}><Eye className="size-4" aria-hidden="true" /> Lihat Detail <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" /></span></span>
      </span>
    </Link>
  );
}

/** Pilihan tahun kerja untuk menampilkan tanggal batas. Hanya mengubah tampilan, tidak mengubah data. */
function PilihTahun({ tahun, bawaan, href }: { tahun: number; bawaan: number; href: (t: number) => Route }) {
  const pilihan = [...new Set([bawaan - 1, bawaan, bawaan + 1, bawaan + 2, tahun])].sort((a, b) => a - b);
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl border border-[#cfe0fb] bg-linear-to-r from-white to-[#eef5ff] px-5 py-4 shadow-panel">
      <span className="grid size-12 flex-none place-items-center rounded-2xl bg-linear-to-br from-[#3b82f6] to-[#1d4ed8] text-white shadow-md"><CalendarClock className="size-6" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1 basis-80">
        <h2 className="font-extrabold text-judul">Lihat tanggal batas untuk tahun kerja {tahun}</h2>
        <p className="mt-0.5 max-w-3xl text-[13px] text-redup">
          Instrumen menulis batas tanpa tahun, misalnya &quot;1 Juli N-1&quot;. Pilih tahun kerja untuk melihat tanggal pastinya. Di tahun kerja {tahun},
          &quot;N-1&quot; berarti menyiapkan anggaran {tahun + 1}. Pilihan ini <b className="text-tinta">hanya untuk melihat</b>, tidak mengubah batas OPD atau nilai.
        </p>
      </div>
      <nav aria-label="Tahun kerja" className="flex flex-wrap gap-1 rounded-full border border-garis bg-white p-1 shadow-sm">
        {pilihan.map((t) => (
          <Link
            key={t}
            href={href(t)}
            scroll={false}
            aria-current={t === tahun ? "true" : undefined}
            className={`flex min-h-10 min-w-20 flex-col items-center justify-center rounded-full px-4 leading-tight transition ${t === tahun ? "bg-linear-to-br from-[#1e4a75] to-navy text-white shadow-md" : "text-tinta hover:bg-[#eef5ff]"}`}
          >
            <b className="text-[15px]">{t}</b>
            {t === bawaan && <span className={`text-[11px] font-semibold ${t === tahun ? "text-[#fcd34d]" : "text-redup"}`}>berjalan</span>}
          </Link>
        ))}
      </nav>
    </section>
  );
}

/** Satu langkah Instrumen: apa, buktinya, batasnya, dan ukuran tepatnya. */
function KartuLangkah({ l, tema, tahun }: { l: Langkah; tema: TemaDimensi; tahun: number }) {
  const a = l.aturan_batas;
  const tanggal = a.jenis === "tanggal_ta" ? a.tenggat.map((t) => tanggalTenggat(t, tahun)) : [];
  const baris = "grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2.5";
  return (
    <article className={`flex h-full flex-col rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel ${tema.kartu}`}>
      <header className="flex gap-3">
        <span className={`grid size-11 flex-none place-items-center rounded-xl bg-linear-to-br text-white shadow ${tema.petak}`}><IkonLangkah nama={l.langkah} className="size-6" /></span>
        <div className="min-w-0">
          <span className="text-[12px] font-bold text-redup">Langkah {l.no_asli ?? "tanpa nomor"}</span>
          <h3 className="font-extrabold leading-snug text-judul">{l.langkah}</h3>
        </div>
      </header>
      {l.variabel && <p className="mt-3 whitespace-pre-line text-[13px] text-redup">{l.variabel}</p>}
      <dl className="mt-3 space-y-3 border-t border-garis pt-3 text-sm">
        <div className={baris}>
          <CalendarClock className="mt-0.5 size-5 text-[#dc2626]" aria-hidden="true" />
          <div>
            <dt className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-redup">Batas waktu <LencanaJenis jenis={l.jenis_batas} /></dt>
            <dd className="mt-0.5">
              {l.batas_teks ?? <span className="text-redup">(kosong di Instrumen)</span>}
              {tanggal.length > 0
                ? <b className="block text-oranye-7">{tanggal.map((t) => (t ? fmt(t) : "tanggal tidak ada")).join(" · ")}</b>
                : a.jenis !== "belum_dipetakan" && uraianAturan(a) !== l.batas_teks && <span className="block text-[12px] text-redup">{uraianAturan(a)}</span>}
            </dd>
          </div>
        </div>
        <div className={baris}>
          <FileText className="mt-0.5 size-5 text-navy-7" aria-hidden="true" />
          <div><dt className="text-[12px] font-semibold text-redup">Sumber bukti</dt><dd className="mt-0.5 whitespace-pre-line">{l.sumber_bukti ?? "–"}</dd></div>
        </div>
        <div className={baris}>
          <Target className="mt-0.5 size-5 text-sukses" aria-hidden="true" />
          <div><dt className="text-[12px] font-semibold text-redup">Target ketepatan</dt><dd className="mt-0.5 whitespace-pre-line">{l.target_ketepatan ?? "–"}</dd></div>
        </div>
        <div className={baris}>
          <UsersRound className="mt-0.5 size-5 text-redup" aria-hidden="true" />
          <div>
            <dt className="text-[12px] font-semibold text-redup">Pelaksana</dt>
            <dd className={`mt-0.5 font-semibold ${l.pelaksana === "belum_ditentukan" ? "text-bahaya" : ""}`}>{LABEL_PELAKSANA[l.pelaksana]}{l.opdPelaksana.length ? ` (${l.opdPelaksana.join(", ")})` : ""}</dd>
          </div>
        </div>
      </dl>
    </article>
  );
}

export default async function HalamanKatalog({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID.test(id)) notFound();
  const data = await halamanKatalog(id);
  if (!data) notFound();
  const { versi, perDimensi, peringatan } = data;
  const [pengguna, periode, semuaVersi] = await Promise.all([requireUser(), dataPeriodeBerjalan(), halamanDaftarKatalog()]);
  const kelola = bolehKelola(pengguna);
  // Bawaan: tahun kerja yang sedang berjalan, supaya tanggalnya sama dengan yang dilihat OPD.
  const tahunBawaan = periode?.tahun ?? new Date().getFullYear();
  const tahun = Number(sp.tahun) >= 2020 && Number(sp.tahun) <= 2100 ? Number(sp.tahun) : tahunBawaan;
  const total = perDimensi.reduce((s, d) => s + d.jumlah, 0);
  const totalJenis = (j: JenisBatas) => perDimensi.reduce((s, d) => s + (d.jenis[j] ?? 0), 0);

  const dim = perDimensi.find((d) => d.no === Number(sp.dimensi) && d.jumlah > 0);
  const isiDim = dim ? data.langkah.filter((l) => l.dimensi_no === dim.no) : [];
  const bagianDim = dim
    ? [
        ...data.subbab.filter((s) => s.dimensi_no === dim.no).map((s) => ({ id: s.id, kode: s.kode, judul: s.judul, isi: isiDim.filter((l) => l.subbab_id === s.id) })),
        { id: LAIN, kode: null, judul: "Langkah lain", isi: isiDim.filter((l) => !data.subbab.some((s) => s.id === l.subbab_id)) },
      ].filter((b) => b.isi.length > 0)
    : [];
  // Dimensi dengan satu bagian langsung menampilkan langkahnya.
  const bagian = bagianDim.find((b) => b.id === sp.bagian) ?? (bagianDim.length === 1 ? bagianDim[0] : undefined);
  const href = (q: { dimensi?: number; bagian?: string; tahun?: number } = {}) => {
    const t = q.tahun ?? tahun;
    const u = new URLSearchParams();
    if (q.dimensi) u.set("dimensi", String(q.dimensi));
    if (q.bagian) u.set("bagian", q.bagian);
    if (t !== tahunBawaan) u.set("tahun", String(t));
    return `/master/katalog/${id}${u.size ? `?${u}` : ""}` as Route;
  };
  const tema = temaDimensi(dim?.no ?? 1);
  const IkonDim = tema.ikon;

  const jejak = (
    <nav aria-label="Jejak" className="flex flex-wrap items-center gap-2 text-sm">
      <Link href="/beranda" className="inline-flex items-center gap-1.5 font-semibold text-navy-7 hover:underline"><Home className="size-4" aria-hidden="true" /> Beranda</Link>
      {(kelola || semuaVersi.length > 1) && (<><span className="text-redup">›</span><Link href="/master/katalog" className="font-semibold text-navy-7 hover:underline">Semua katalog</Link></>)}
      <span className="text-redup">›</span>
      {dim ? <Link href={href()} className="font-semibold text-navy-7 hover:underline">{versi.nama}</Link> : <span className="font-bold">{versi.nama}</span>}
      {dim && (<><span className="text-redup">›</span>{bagian && bagianDim.length > 1 ? <Link href={href({ dimensi: dim.no })} className="font-semibold text-navy-7 hover:underline">Dimensi {dim.no}. {dim.nama}</Link> : <span className="font-bold">Dimensi {dim.no}. {dim.nama}</span>}</>)}
      {bagian && bagianDim.length > 1 && (<><span className="text-redup">›</span><span className="font-bold">{bagian.kode ? `${bagian.kode}. ` : ""}{bagian.judul}</span></>)}
    </nav>
  );

  // ---------- Tingkat 3: langkah dalam satu bagian ----------
  if (dim && bagian) {
    return (
      <div className="space-y-5">
        {jejak}
        <BannerHalaman
          judul={bagian.judul}
          label={`Katalog Instrumen · Dimensi ${dim.no}. ${dim.nama}${bagian.kode ? ` · Bagian ${bagian.kode}` : ""}`}
          ikon={<IkonLangkah nama={bagian.judul} className="size-8" />}
          petak={tema.petak}
          info={`${bagian.isi.length} langkah`}
        />
        {bagian.isi.some((l) => l.aturan_batas.jenis === "tanggal_ta") && (
          <PilihTahun tahun={tahun} bawaan={tahunBawaan} href={(t) => href({ dimensi: dim.no, bagian: bagian.id, tahun: t })} />
        )}
        <div className="flex justify-end empty:hidden">
          {kelola && data.bolehAturPelaksana && <Link href={`/master/katalog/${id}/pelaksana?dimensi=${dim.no}` as Route} className="inline-flex min-h-9 items-center rounded-md border border-garis-kuat bg-panel px-3 text-[13px] font-semibold hover:bg-[#f1f5f8]">Atur pelaksana</Link>}
        </div>
        <ol className="grid gap-4 lg:grid-cols-2 min-[100rem]:grid-cols-3">
          {bagian.isi.map((l) => <li key={l.id}><KartuLangkah l={l} tema={tema} tahun={tahun} /></li>)}
        </ol>
        <Link href={bagianDim.length > 1 ? href({ dimensi: dim.no }) : href()} className="inline-flex text-sm font-semibold text-navy-7 hover:underline">← Kembali ke {bagianDim.length > 1 ? `Dimensi ${dim.no}` : "semua dimensi"}</Link>
      </div>
    );
  }

  // ---------- Tingkat 2: bagian dalam satu dimensi ----------
  if (dim) {
    return (
      <div className="space-y-5">
        {jejak}
        <BannerHalaman judul={dim.nama} label={`Katalog Instrumen · Dimensi ${dim.no}`} ikon={<IkonDim className="size-8" aria-hidden="true" />} petak={tema.petak} info={`${bagianDim.length} bagian · ${dim.jumlah} langkah`}>
          Pilih bagian untuk melihat langkah, bukti, batas waktu, dan target ketepatannya.
        </BannerHalaman>
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 min-[100rem]:grid-cols-4">
          {bagianDim.map((b) => (
            <li key={b.id}>
              <Kartu href={href({ dimensi: dim.no, bagian: b.id })} tema={tema} label={b.kode ? `Bagian ${b.kode}` : "Bagian"} judul={b.judul} ikon={<IkonLangkah nama={b.judul} className="size-8" />} info={`${b.isi.length} langkah`} kurang={belumJelas(b.isi)} />
            </li>
          ))}
        </ol>
        <Link href={href()} className="inline-flex text-sm font-semibold text-navy-7 hover:underline">← Kembali ke semua dimensi</Link>
      </div>
    );
  }

  // ---------- Tingkat 1: dimensi ----------
  return (
    <div className="space-y-5">
      {jejak}
      <BannerHalaman judul={versi.nama} label="Katalog Instrumen" info={`${total} langkah`}>
        Langkah standar kabupaten yang menjadi patokan penilaian. Pilih dimensi, lalu bagiannya.
      </BannerHalaman>
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm text-redup">
            <LencanaKatalog status={versi.status} />
            {versi.berkas_nama}{versi.dasar_hukum ? ` · ${versi.dasar_hukum}` : ""} · {total} langkah
          </p>
        </div>
        {kelola && data.bolehAturPelaksana && (
          <Link href={`/master/katalog/${id}/pelaksana` as Route} className="inline-flex min-h-9 items-center rounded-md border border-garis-kuat bg-panel px-3 text-[13px] font-semibold hover:bg-[#f1f5f8]">
            Atur pelaksana
          </Link>
        )}
        {kelola && versi.status === "draf" && (
          <div className="flex flex-wrap gap-3">
            <TombolAksi aksi={tetapkanKatalogAction} nama="id" nilai={versi.id} label="Tetapkan sebagai berlaku" konfirmasi="Ya, tetapkan berlaku" variant="utama" />
            <TombolAksi aksi={hapusKatalogAction} nama="id" nilai={versi.id} label="Hapus draf" konfirmasi="Ya, hapus draf ini" variant="bahaya" />
          </div>
        )}
      </div>

      <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {perDimensi.filter((d) => d.jumlah > 0).map((d) => {
          const t = temaDimensi(d.no);
          const Ikon = t.ikon;
          const isi = data.langkah.filter((l) => l.dimensi_no === d.no);
          const jumlahBagian = new Set(isi.map((l) => l.subbab_id)).size;
          return (
            <li key={d.no}>
              <Kartu href={href({ dimensi: d.no })} tema={t} label={`Dimensi ${d.no}`} judul={d.nama} ikon={<Ikon className="size-8" aria-hidden="true" />} info={`${d.jumlah} langkah dalam ${jumlahBagian} bagian`} kurang={belumJelas(isi)} />
            </li>
          );
        })}
      </ol>

      <details className="rounded-xl border border-garis bg-panel px-5 py-3 shadow-panel">
        <summary className="cursor-pointer text-sm font-bold text-navy-7">Rekap jenis batas waktu per dimensi</summary>
        <div className="mt-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-garis bg-cekung text-left text-[13px] text-redup">
                  <th className="px-3 py-2.5 font-semibold">Dimensi</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Langkah</th>
                  {URUTAN_JENIS.map((j) => <th key={j} className="px-2 py-2.5 text-right font-semibold">{LABEL_JENIS_BATAS[j]}</th>)}
                  <th className="px-3 py-2.5 text-right font-semibold">Pelaksana belum</th>
                </tr>
              </thead>
              <tbody>
                {perDimensi.map((d) => (
                  <tr key={d.no} className="border-b border-[#f0f3f6]">
                    <td className="px-3 py-2">
                      <Link href={href({ dimensi: d.no })} className="font-semibold text-navy-7 hover:underline">{d.no}. {d.nama}</Link>
                    </td>
                    <td className="px-3 py-2 text-right font-bold">{d.jumlah || <span className="font-normal text-redup">–</span>}</td>
                    {URUTAN_JENIS.map((j) => (
                      <td key={j} className={`px-2 py-2 text-right ${j === "belum_dipetakan" && d.jenis[j] ? "font-bold text-bahaya" : "text-redup"}`}>{d.jenis[j] ?? ""}</td>
                    ))}
                    <td className={`px-3 py-2 text-right ${d.pelaksanaBelum ? "font-bold text-bahaya" : "text-redup"}`}>{d.jumlah ? d.pelaksanaBelum : ""}</td>
                  </tr>
                ))}
                <tr className="bg-cekung font-bold">
                  <td className="px-3 py-2">Jumlah</td>
                  <td className="px-3 py-2 text-right">{total}</td>
                  {URUTAN_JENIS.map((j) => <td key={j} className="px-2 py-2 text-right">{totalJenis(j) || ""}</td>)}
                  <td className="px-3 py-2 text-right">{perDimensi.reduce((s, d) => s + d.pelaksanaBelum, 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </details>

      {peringatan.length > 0 && (
        <details className="rounded-xl border border-[#f8e7cf] bg-[#fff6ea] px-5 py-3 text-sm">
          <summary className="cursor-pointer font-semibold text-[#9a5b14]">{peringatan.length} catatan data dari berkas Instrumen</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {peringatan.map((p, i) => <li key={i}>{p.pesan}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

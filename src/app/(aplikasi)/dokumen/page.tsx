import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { ArrowRight, CalendarCheck, CalendarDays, CheckCircle2, Home, Send, Upload } from "lucide-react";
import { formatTanggal } from "@/core/lib/tanggal";
import { dataRekomendasiOpd } from "@/modules/koordinator";
import { DaftarRekomendasi } from "@/modules/koordinator/ui";
import { ButirBukti } from "@/modules/penilaian/ui";
import { halamanRencanaAksi, IkonLangkah, LencanaBatas, temaDimensi, type LangkahTampil } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Dokumen saya" };

// Halaman dokumen untuk pengguna awam (permintaan 19 Des 2026), tiga tingkat:
//   1. kartu dimensi → 2. kartu langkah dalam dimensi → 3. dokumen satu langkah saja.

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const TERKIRIM = new Set(["diajukan", "diperiksa", "terverifikasi"]);

interface Paket {
  l: LangkahTampil;
  x: LangkahTampil["kejadian"][number];
  butir: string[];
  terunggah: number;
  keadaan: "perlu" | "siap" | "terkirim";
}

const persen = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function Kemajuan({ a, b, kecil = false }: { a: number; b: number; kecil?: boolean }) {
  return (
    <span className="flex w-full items-center gap-2">
      <span className={`flex-1 overflow-hidden rounded-full bg-[#edf2f7] ${kecil ? "h-1.5" : "h-2"}`}>
        <span className={`block h-full rounded-full ${a >= b && b > 0 ? "bg-sukses" : "bg-[#f0b866]"}`} style={{ width: `${persen(a, b)}%` }} />
      </span>
      <span className="whitespace-nowrap text-[13px] font-semibold"><b>{a}</b>/{b} dokumen</span>
    </span>
  );
}

/** Tingkat 3: dokumen satu langkah (satu periode bila berkala) dengan tombol unggah dan kirim. */
function KartuPaket({ p, opdId }: { p: Paket; opdId: string }) {
  const { l, x, butir, terunggah, keadaan } = p;
  const status = x.isian?.status ?? null;
  const bisaUbah = !status || status === "draf" || status === "dikembalikan";
  const href = `/rencana-aksi?dimensi=${l.dimensiNo}&bagian=${encodeURIComponent(l.grup.kunci)}&buka=${l.kunci}` as Route;
  return (
    <li className={`${panel} p-5`}>
      <div className="flex flex-wrap items-center gap-2">
        {x.label && <b className="text-judul">{x.label}</b>}
        <span className="text-[13px] text-redup">{x.batas ? <>Batas <b className="text-oranye-7">{formatTanggal(x.batas)}</b></> : x.labelBatas}</span>
        <span className="flex-1" />
        <LencanaBatas nada={x.nada} label={x.labelBatas} />
      </div>
      <div className="mt-3"><Kemajuan a={terunggah} b={butir.length} /></div>
      <ul className="mt-3 grid gap-2">
        {butir.map((nama, i) => (
          <ButirBukti key={i} k={{ opdId, langkahId: l.kunci, kejadian: x.ke }} no={i + 1} nama={nama} bukti={x.isian?.bukti.find((b) => b.slot === i + 1)} bisaUbah={bisaUbah} />
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-garis pt-3 text-sm">
        {keadaan === "terkirim" ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-sukses">
            <CheckCircle2 className="size-4" aria-hidden="true" /> Sudah dikirim{status === "terverifikasi" ? " dan terverifikasi" : ", menunggu pemeriksaan"}
          </span>
        ) : (
          <>
            <Link href={href} className={`inline-flex min-h-11 items-center gap-2 rounded-md px-5 font-bold ${terunggah > 0 ? "bg-navy text-white hover:bg-[#254c70]" : "border border-garis-kuat text-navy-7 hover:bg-cekung"}`}>
              <Send className="size-4" aria-hidden="true" /> Isi tanggal selesai & kirim
            </Link>
            {status === "dikembalikan" && <span className="font-semibold text-bahaya">Dikembalikan Sekretariat, perlu diperbaiki</span>}
            {terunggah === 0 && <span className="text-[13px] text-redup">Unggah minimal satu dokumen dulu.</span>}
          </>
        )}
      </div>
    </li>
  );
}

export default async function HalamanDokumen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanRencanaAksi();

  if (!data.periode) {
    return (
      <div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan. Daftar dokumen muncul setelah Sekretariat memulai periode tahun kerja.</div>
    );
  }

  const semua: Paket[] = data.langkah.flatMap((l) =>
    l.kejadian.map((x) => {
      const butir = l.bukti.length ? l.bukti : ["Bukti dokumen"];
      const terunggah = x.isian?.bukti.length ?? 0;
      const keadaan: Paket["keadaan"] = x.isian && TERKIRIM.has(x.isian.status) ? "terkirim" : terunggah >= butir.length ? "siap" : "perlu";
      return { l, x, butir, terunggah, keadaan };
    }),
  );
  const ringkas = (ps: readonly Paket[]) => ({
    dokumen: ps.reduce((n, p) => n + p.butir.length, 0),
    terunggah: ps.reduce((n, p) => n + p.terunggah, 0),
    perlu: ps.filter((p) => p.keadaan === "perlu").length,
    terkirim: ps.filter((p) => p.keadaan === "terkirim").length,
    lewat: ps.filter((p) => p.keadaan !== "terkirim" && p.x.nada === "lewat").length,
    batasTerdekat: ps.filter((p) => p.keadaan !== "terkirim" && p.x.batas).map((p) => p.x.batas!).sort()[0] ?? null,
  });

  const dim = data.perDimensi.find((d) => d.no === Number(sp.dimensi));
  const kunciLangkah = typeof sp.langkah === "string" ? sp.langkah : null;
  const langkahDipilih = dim && kunciLangkah ? data.langkah.find((l) => l.kunci === kunciLangkah && l.dimensiNo === dim.no) : undefined;
  const total = ringkas(semua);

  const jejak = (
    <nav aria-label="Jejak" className="flex flex-wrap items-center gap-2 text-sm">
      <Link href="/beranda" className="inline-flex items-center gap-1.5 font-semibold text-navy-7 hover:underline"><Home className="size-4" aria-hidden="true" /> Beranda</Link>
      <span className="text-redup">›</span>
      {dim ? <Link href="/dokumen" className="font-semibold text-navy-7 hover:underline">Dokumen saya</Link> : <span className="font-bold">Dokumen saya</span>}
      {dim && (
        <>
          <span className="text-redup">›</span>
          {langkahDipilih ? (
            <Link href={`/dokumen?dimensi=${dim.no}` as Route} className="font-semibold text-navy-7 hover:underline">Dimensi {dim.no}. {dim.nama}</Link>
          ) : (
            <span className="font-bold">Dimensi {dim.no}. {dim.nama}</span>
          )}
        </>
      )}
      {langkahDipilih && (
        <>
          <span className="text-redup">›</span>
          <span className="font-bold">{langkahDipilih.kode ? `${langkahDipilih.kode}. ` : ""}{langkahDipilih.langkah}</span>
        </>
      )}
    </nav>
  );

  // ---------- Tingkat 3: dokumen satu langkah ----------
  if (dim && langkahDipilih) {
    const tema = temaDimensi(dim.no);
    const paket = semua.filter((p) => p.l.kunci === langkahDipilih.kunci);
    const r = ringkas(paket);
    const rekomendasi = (await dataRekomendasiOpd(data.periode.tahun, data.opdId)).get(langkahDipilih.kunci) ?? [];
    return (
      <div className="space-y-5">
        {jejak}
        <BannerHalaman
          judul={langkahDipilih.langkah}
          label={`Dimensi ${dim.no} · langkah ${langkahDipilih.kode ?? "–"}`}
          ikon={<IkonLangkah nama={langkahDipilih.langkah} className="size-8" />}
          petak={tema.petak}
          info={`${r.terunggah} dari ${r.dokumen} dokumen terunggah`}
        >
          Unggah dokumen di bawah, lalu isi tanggal selesai dan kirim ke Sekretariat.
        </BannerHalaman>
        <DaftarRekomendasi daftar={rekomendasi} tandai />
        <ol className="grid gap-3">
          {paket.map((p) => <KartuPaket key={p.x.ke} p={p} opdId={data.opdId} />)}
        </ol>
        <Link href={`/dokumen?dimensi=${dim.no}` as Route} className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-7 hover:underline">← Kembali ke daftar langkah Dimensi {dim.no}</Link>
      </div>
    );
  }

  // ---------- Tingkat 2: kartu langkah dalam satu dimensi ----------
  if (dim) {
    const tema = temaDimensi(dim.no);
    const langkahDim = data.langkah
      .filter((l) => l.dimensiNo === dim.no)
      .map((l) => ({ l, r: ringkas(semua.filter((p) => p.l.kunci === l.kunci)) }))
      .sort((a, b) => (a.r.batasTerdekat ?? "9999").localeCompare(b.r.batasTerdekat ?? "9999"));
    const rd = ringkas(semua.filter((p) => p.l.dimensiNo === dim.no));
    const IkonDim = tema.ikon;
    return (
      <div className="space-y-5">
        {jejak}
        <BannerHalaman
          judul={dim.nama}
          label={`Dokumen saya · Dimensi ${dim.no}`}
          ikon={<IkonDim className="size-8" aria-hidden="true" />}
          petak={tema.petak}
          info={`${rd.terunggah} dari ${rd.dokumen} dokumen terunggah`}
        >
          Pilih langkah untuk melihat dan mengunggah dokumennya. Langkah diurutkan dari batas waktu terdekat.
          <div className="mt-2 max-w-xl"><Kemajuan a={rd.terunggah} b={rd.dokumen} /></div>
        </BannerHalaman>
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 min-[100rem]:grid-cols-4">
          {langkahDim.map(({ l, r }) => {
            const selesai = r.terkirim === l.kejadian.length;
            return (
              <li key={l.kunci}>
                <Link
                  href={`/dokumen?dimensi=${dim.no}&langkah=${l.kunci}` as Route}
                  className={`group flex h-full flex-col gap-3 rounded-2xl border bg-linear-to-br from-white via-white p-4 shadow-panel transition hover:-translate-y-0.5 hover:shadow-lg ${tema.kartu}`}
                >
                  <span className="flex items-start gap-3">
                    <span className={`grid size-12 flex-none place-items-center rounded-xl bg-linear-to-br text-white shadow ${tema.petak}`}>
                      <IkonLangkah nama={l.langkah} className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-[12px] font-bold text-redup">Langkah {l.kode ?? "–"}{l.sumber === "khusus" ? " · kegiatan khusus (pemantauan)" : ""}</span>
                      <b className="block leading-snug text-judul">{l.langkah}</b>
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-[13px]">
                    {r.batasTerdekat && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#dc2626]"><CalendarDays className="size-4" aria-hidden="true" /> {formatTanggal(r.batasTerdekat)}</span>
                    )}
                    {selesai ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-sukses-1 px-2 py-0.5 text-[12px] font-bold text-sukses"><CheckCircle2 className="size-3.5" aria-hidden="true" /> Sudah dikirim</span>
                    ) : r.lewat > 0 ? (
                      <LencanaBatas nada="lewat" label="Lewat batas" />
                    ) : null}
                    {l.kejadian.length > 1 && <span className="rounded-md bg-[#eef2f7] px-2 py-0.5 text-[12px] font-bold text-[#4a617c]">{l.kejadian.length} periode</span>}
                  </span>
                  <span className="mt-auto flex items-center gap-3">
                    <Kemajuan a={r.terunggah} b={r.dokumen} kecil />
                    <ArrowRight className="size-4 flex-none text-redup transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // ---------- Tingkat 1: kartu dimensi ----------
  return (
    <div className="space-y-5">
      {jejak}
      <BannerHalaman judul="Dokumen saya" info={`${total.terunggah} dari ${total.dokumen} dokumen terunggah`}>
        Dokumen bukti yang harus dikirim perangkat daerah Anda. Pilih dimensi untuk mulai mengunggah.
      </BannerHalaman>

      <ol className="grid gap-3 md:grid-cols-3">
        {[
          { no: 1, ikon: Upload, judul: "Unggah dokumen", isi: "Pilih dimensi, lalu langkah, lalu klik Unggah bukti pada setiap dokumen." },
          { no: 2, ikon: CalendarCheck, judul: "Isi tanggal selesai", isi: "Klik Isi tanggal selesai & kirim, lalu masukkan tanggal kegiatan selesai." },
          { no: 3, ikon: Send, judul: "Kirim ke Sekretariat", isi: "Tekan Kirim ke Sekretariat. Dokumen akan diperiksa Tim Pengendali." },
        ].map((t) => (
          <li key={t.no} className={`${panel} flex gap-3 p-4`}>
            <span className="grid size-10 flex-none place-items-center rounded-full bg-[#e6edf5] text-navy-7"><t.ikon className="size-5" aria-hidden="true" /></span>
            <span>
              <b className="block text-sm text-judul">{t.no}. {t.judul}</b>
              <span className="text-[13px] text-redup">{t.isi}</span>
            </span>
          </li>
        ))}
      </ol>

      <section className={`${panel} flex flex-wrap items-center gap-4 p-4`}>
        <span className="text-sm font-semibold">Semua dokumen terunggah</span>
        <span className="min-w-60 flex-1"><Kemajuan a={total.terunggah} b={total.dokumen} /></span>
        <span className="text-[13px] text-redup">{total.terkirim} dari {semua.length} langkah sudah dikirim</span>
      </section>

      <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.perDimensi.map((d) => {
          const tema = temaDimensi(d.no);
          const Ikon = tema.ikon;
          const r = ringkas(semua.filter((p) => p.l.dimensiNo === d.no));
          return (
            <li key={d.no}>
              <Link
                href={`/dokumen?dimensi=${d.no}` as Route}
                className={`group flex h-full gap-4 rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel transition hover:-translate-y-0.5 hover:shadow-lg ${tema.kartu}`}
              >
                <span className={`grid size-16 flex-none place-items-center rounded-2xl bg-linear-to-br text-white shadow-md ${tema.petak}`}>
                  <Ikon className="size-8" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className={`self-start rounded-md px-2 py-0.5 text-[12px] font-bold ${tema.pil}`}>Dimensi {d.no}</span>
                  <b className="text-[19px] font-extrabold leading-tight text-judul">{d.nama}</b>
                  <span className="text-[13px] text-redup">{d.jumlah} langkah · {r.perlu} masih perlu dokumen</span>
                  {r.batasTerdekat && (
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#dc2626]"><CalendarDays className="size-4" aria-hidden="true" /> Batas terdekat {formatTanggal(r.batasTerdekat)}</span>
                  )}
                  <span className="mt-1"><Kemajuan a={r.terunggah} b={r.dokumen} kecil /></span>
                  <span className={`mt-2 inline-flex min-h-9 items-center gap-2 self-center rounded-full px-4 text-sm font-bold ${tema.tombol}`}>
                    <Upload className="size-4" aria-hidden="true" /> Buka dokumen <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

import { createElement } from "react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { ArrowRight, CalendarDays, Eye, FileText, Home, ListChecks, Megaphone, MessageSquareText, UsersRound } from "lucide-react";
import { formatTanggal } from "@/core/lib/tanggal";
import { LencanaJenis } from "@/modules/master/ui";
import { BannerArahan } from "@/modules/kendali/ui";
import { dataRekomendasiOpd, type RekomendasiTampil } from "@/modules/koordinator";
import { DaftarRekomendasi } from "@/modules/koordinator/ui";
import { LABEL_STATUS } from "@/modules/penilaian";
import { FormRealisasi } from "@/modules/penilaian/ui";
import { halamanRencanaAksi, LencanaBatas, Popup, ringkasKejadian, temaDimensi, type LangkahTampil, type TemaDimensi } from "@/modules/rencana-aksi/ui";
import { FormImporTemplat, FormKegiatan, RincianTahapan, TombolKegiatan } from "@/modules/rencana-opd/ui";
import type { RincianTampil } from "@/modules/rencana-opd";

export const metadata: Metadata = { title: "Rencana aksi & realisasi" };

type Data = Exclude<Awaited<ReturnType<typeof halamanRencanaAksi>>, { periode: null }>;

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const ringkas = (isi: readonly LangkahTampil[]) => ringkasKejadian(isi.flatMap((l) => l.kejadian));
const WARNA_STATUS: Record<string, string> = {
  belum: "bg-[#edf2f7] text-redup",
  draf: "bg-[#fef3c7] text-waspada",
  diajukan: "bg-info-1 text-info",
  diperiksa: "bg-ungu-1 text-ungu",
  dikembalikan: "bg-bahaya-1 text-bahaya",
  terverifikasi: "bg-sukses-1 text-sukses",
};

/** Kartu dimensi/bagian bergaya desain pengguna: petak ikon berwarna, pil dimensi, rentang tanggal, tombol Lihat Detail. */
function Kartu({ href, tema, label, judul, r, info }: { href: Route; tema: TemaDimensi; label: string; judul: string; r: ReturnType<typeof ringkas>; info: string }) {
  const Ikon = tema.ikon;
  return (
    <Link
      href={href}
      className={`group flex h-full gap-4 rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel transition hover:-translate-y-0.5 hover:shadow-lg ${tema.kartu}`}
    >
      <span className={`grid size-16 flex-none place-items-center rounded-2xl bg-linear-to-br text-white shadow-md ${tema.petak}`}>
        <Ikon className="size-8" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${tema.pil}`}>{label}</span>
        <b className="mt-1.5 text-[19px] font-extrabold leading-tight text-judul">{judul}</b>
        {r.awal && r.akhir && (
          <span className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-[#dc2626]">
            <CalendarDays className="size-4" aria-hidden="true" />
            {r.awal === r.akhir ? formatTanggal(r.awal) : `${formatTanggal(r.awal)} – ${formatTanggal(r.akhir)}`}
          </span>
        )}
        <span className="mt-1 flex items-start gap-1.5 text-[13px] text-redup">
          <UsersRound className="mt-0.5 size-4 flex-none" aria-hidden="true" />
          {info}
        </span>
        <span className="mt-2 flex flex-wrap gap-1.5">
          {r.lewat > 0 && <LencanaBatas nada="lewat" label={`${r.lewat} lewat batas`} />}
          {r.dekat > 0 && <LencanaBatas nada="dekat" label={`${r.dekat} mendekati batas`} />}
          {r.dikembalikan > 0 && <LencanaBatas nada="lewat" label={`${r.dikembalikan} dikembalikan`} />}
          {r.jumlah > 0 && <LencanaBatas nada={r.diajukan === r.jumlah ? "aman" : "tanpa_tanggal"} label={`${r.diajukan} dari ${r.jumlah} diajukan`} />}
        </span>
        <span className={`mt-3 inline-flex min-h-9 items-center gap-2 self-center rounded-full px-4 text-sm font-bold transition ${tema.tombol}`}>
          <Eye className="size-4" aria-hidden="true" /> Lihat Detail <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

/** Baris ringkas satu langkah; klik membuka jendela isian. */
function BarisLangkah({ l, href, rincian = [], rekomendasi = 0 }: { l: LangkahTampil; href: Route; rincian?: RincianTampil[]; rekomendasi?: number }) {
  const satu = l.kejadian.length === 1 ? l.kejadian[0]! : null;
  const status = satu ? (satu.isian?.status ?? "belum") : null;
  const r = ringkasKejadian(l.kejadian);
  const perluIsi = status === "belum" || status === "draf" || status === "dikembalikan" || (!satu && r.diajukan < r.jumlah);
  return (
    <li>
      <Link href={href} scroll={false} className={`${panel} flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:border-[#9cb6d0]`}>
        <span className="grid min-w-9 flex-none place-items-center rounded-full bg-[#edf3f9] px-2 py-1.5 text-[13px] font-extrabold text-navy-7">{l.kode ?? "–"}</span>
        <span className="min-w-0 flex-1">
          <b className="block leading-snug text-judul">{l.langkah}</b>
          <span className="text-[13px] text-redup">
            {satu?.batas ? <>Batas <b className="text-oranye-7">{formatTanggal(satu.batas)}</b></> : l.kejadian.length > 1 ? `${l.kejadian.length} periode isian` : l.status.label}
            {l.sumber === "khusus" && " · pemantauan, tidak masuk nilai KSKK"}
          </span>
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            {satu && (
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-bold ${(satu.isian?.bukti.length ?? 0) >= Math.max(1, l.bukti.length) ? "bg-sukses-1 text-sukses" : "bg-[#fff4dc] text-waspada"}`}>
                <FileText className="size-3.5" aria-hidden="true" /> Dokumen {satu.isian?.bukti.length ?? 0}/{Math.max(1, l.bukti.length)}
              </span>
            )}
            {rincian.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#eef2f7] px-2 py-0.5 text-[12px] font-bold text-[#4a617c]">
                <ListChecks className="size-3.5" aria-hidden="true" /> {rincian.length} rincian tahapan
              </span>
            )}
            {rekomendasi > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#dbeafe] px-2 py-0.5 text-[12px] font-bold text-[#1d4ed8]">
                <MessageSquareText className="size-3.5" aria-hidden="true" /> {rekomendasi} rekomendasi koordinator
              </span>
            )}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          {satu ? <LencanaBatas nada={satu.nada} label={satu.labelBatas} /> : <LencanaBatas nada={r.diajukan === r.jumlah ? "aman" : "tanpa_tanggal"} label={`${r.diajukan}/${r.jumlah} diajukan`} />}
          {status && <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${WARNA_STATUS[status]}`}>{LABEL_STATUS[status]}</span>}
        </span>
        <span className={`inline-flex min-h-9 items-center rounded-md px-3 text-[13px] font-bold ${perluIsi ? "bg-navy text-white" : "border border-garis-kuat"}`}>{perluIsi ? "Isi" : "Lihat"}</span>
      </Link>
    </li>
  );
}

/** Isi jendela: ukuran langkah lalu isian OPD (per kejadian untuk langkah berkala). */
function IsiPopup({ l, data, rekomendasi }: { l: LangkahTampil; data: Data; rekomendasi: RekomendasiTampil[] }) {
  const satu = l.kejadian.length === 1 ? l.kejadian[0]! : null;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-[13px] text-redup">Dimensi {l.dimensiNo} · {l.kode ?? "–"} · {data.opdNama}</p>
        {satu && <LencanaBatas nada={satu.nada} label={satu.labelBatas} />}
      </div>
      <h2 className="mt-1 text-[clamp(20px,2.6vw,26px)] font-extrabold leading-tight text-judul">{l.langkah}</h2>

      <dl className="mt-4 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[11em_minmax(0,1fr)]">
        {l.variabel && (<><dt className="text-redup">Variabel / sub indikator</dt><dd className="whitespace-pre-line">{l.variabel}</dd></>)}
        <dt className="text-redup">Batas waktu</dt>
        <dd>
          {satu?.batas ? <b>{formatTanggal(satu.batas)}</b> : l.jenisBatas ? <LencanaJenis jenis={l.jenisBatas} /> : <span className="text-redup">{l.status.label}</span>}
          {l.batasTeks && <span className="ml-2 text-[13px] text-redup">{l.batasTeks}</span>}
        </dd>
        <dt className="text-redup">Target ketepatan</dt>
        <dd className="whitespace-pre-line">
          {l.targetKetepatan ?? "–"}
        </dd>
        {l.sumber === "khusus" && (<><dt className="text-redup">Sumber</dt><dd className="text-[13px]">Kegiatan khusus OPD, disahkan Sekretariat · <b>pemantauan, tidak masuk nilai KSKK</b></dd></>)}
      </dl>
      <DaftarRekomendasi daftar={rekomendasi} tandai />

      {satu ? (
        <FormRealisasi opdId={data.opdId} langkahId={l.kunci} kejadian={satu.ke} batas={satu.batas} butir={l.bukti} isian={satu.isian} hariIni={data.hariIni} />
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-redup">Langkah berkala: diisi sekali untuk setiap periode berikut.</p>
          {l.kejadian.map((x) => (
            <details key={x.ke} className="rounded-lg border border-garis bg-cekung px-4 py-2" open={x.isian?.status === "dikembalikan"}>
              <summary className="flex cursor-pointer flex-wrap items-center gap-2 py-1">
                <b>{x.label}</b>
                {x.batas && <span className="text-sm font-bold text-oranye-7">batas {formatTanggal(x.batas)}</span>}
                <LencanaBatas nada={x.nada} label={x.labelBatas} />
                {x.isian && <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${WARNA_STATUS[x.isian.status]}`}>{LABEL_STATUS[x.isian.status]}</span>}
              </summary>
              <FormRealisasi opdId={data.opdId} langkahId={l.kunci} kejadian={x.ke} batas={x.batas} butir={l.bukti} isian={x.isian} hariIni={data.hariIni} />
            </details>
          ))}
        </div>
      )}
      {l.sumber === "instrumen" && (
        <RincianTahapan
          opdId={data.opdId}
          langkahId={l.kunci}
          batas={satu?.batas ?? null}
          rincian={data.rincian.get(l.kunci) ?? []}
          terkunci={l.kejadian.some((x) => x.isian && ["diajukan", "diperiksa", "terverifikasi"].includes(x.isian.status))}
        />
      )}
    </>
  );
}

const STATUS_USULAN: Record<string, { label: string; kelas: string }> = {
  draf: { label: "Draf", kelas: "bg-[#fef3c7] text-waspada" },
  diajukan: { label: "Menunggu pengesahan", kelas: "bg-info-1 text-info" },
  dikembalikan: { label: "Dikembalikan", kelas: "bg-bahaya-1 text-bahaya" },
};

/** Usulan kegiatan khusus OPD (belum disahkan) dan formulir menambahnya. */
function KegiatanKhusus({ data, dimensiNo }: { data: Data; dimensiNo: number }) {
  const usulan = data.usulan.filter((k) => k.dimensi_no === dimensiNo);
  return (
    <section className={`${panel} p-5`}>
      <h2 className="text-base font-bold">Usulan kegiatan khusus OPD</h2>
      <p className="mt-1 text-sm text-redup">
        Kegiatan teknis perangkat daerah yang tidak ada di Instrumen (mis. data NBM/PPH/FSVA, cadangan pangan). Setelah diajukan dan
        <b> disahkan Sekretariat</b>, kegiatan muncul di daftar di atas dan <b>dipantau</b> Tim dengan batas dan target yang Anda tulis. Kegiatan khusus <b>tidak masuk nilai KSKK</b>.
      </p>
      {usulan.length > 0 && (
        <ul className="mt-4 grid gap-3">
          {usulan.map((k) => {
            const st = STATUS_USULAN[k.status]!;
            const bisaUbah = k.status === "draf" || k.status === "dikembalikan";
            return (
              <li key={k.id} className="rounded-lg border border-garis bg-cekung p-4 text-sm">
                <div className="flex flex-wrap items-start gap-2">
                  <b className="flex-1 leading-snug">{k.kode ? `${k.kode} ` : ""}{k.langkah}</b>
                  <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${st.kelas}`}>{st.label}</span>
                </div>
                <p className="mt-1 text-[13px] text-redup">Batas <b className="text-tinta">{formatTanggal(k.batas)}</b> · target: {k.target_ketepatan} · bukti: {k.sumber_bukti ?? "–"}</p>
                {k.status === "dikembalikan" && k.catatan_sekretariat && (
                  <p className="mt-2 rounded-md bg-bahaya-1 px-3 py-2 text-[13px]"><b className="text-bahaya">Catatan Sekretariat:</b> {k.catatan_sekretariat}</p>
                )}
                {bisaUbah && (
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    <TombolKegiatan aksi="ajukan" opdId={data.opdId} id={k.id} label="Ajukan ke Sekretariat" />
                    <TombolKegiatan aksi="hapus" opdId={data.opdId} id={k.id} label="Hapus" />
                    <details className="basis-full">
                      <summary className="cursor-pointer text-[13px] font-semibold text-navy-7">Ubah kegiatan</summary>
                      <div className="mt-3">
                        <FormKegiatan
                          opdId={data.opdId}
                          dimensi={data.dimensi}
                          awal={{ id: k.id, dimensiNo: k.dimensi_no, kode: k.kode, langkah: k.langkah, variabel: k.variabel, sumberBukti: k.sumber_bukti, batas: k.batas, targetKetepatan: k.target_ketepatan }}
                        />
                      </div>
                    </details>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <details className="mt-4 rounded-lg border border-dashed border-garis-kuat px-4 py-3" open={usulan.length === 0}>
        <summary className="cursor-pointer text-sm font-bold text-navy-7">+ Tambah kegiatan khusus</summary>
        <div className="mt-3">
          <FormKegiatan opdId={data.opdId} dimensi={data.dimensi} dimensiAwal={dimensiNo} />
        </div>
      </details>
    </section>
  );
}

export default async function HalamanRencanaAksi({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanRencanaAksi();

  if (!data.periode) {
    return (
      <div className="space-y-4">
        <BannerHalaman judul="Rencana aksi KSKK" />
        <div className={`${panel} p-6`}>
          <p className="font-semibold">Belum ada periode yang berjalan.</p>
          <p className="mt-1 text-sm text-redup">Langkah KSKK muncul di sini setelah Sekretariat memulai periode tahun kerja.</p>
        </div>
      </div>
    );
  }

  const { periode, perDimensi, grup, langkah, hariIni } = data;
  const dim = perDimensi.find((d) => d.no === Number(sp.dimensi));
  const bagian = typeof sp.bagian === "string" ? sp.bagian : null;
  const gr = dim && bagian ? grup.find((g) => g.kunci === bagian && g.dimensiNo === dim.no) : undefined;
  const semua = ringkas(langkah);
  const urlBagian = (d: number, g: string) => `/rencana-aksi?dimensi=${d}&bagian=${encodeURIComponent(g)}`;

  const rekomendasi = await dataRekomendasiOpd(periode.tahun, data.opdId);

  const ringkasan = (
    <p className="text-sm text-redup">
      Periode tahun kerja <b className="text-tinta">{periode.tahun}</b> · {langkah.length} langkah · <b className="text-tinta">{semua.diajukan} dari {semua.jumlah}</b> isian sudah diajukan · posisi {formatTanggal(hariIni)}
    </p>
  );
  const keterangan = (
    <div className="flex gap-3 rounded-xl border border-garis bg-panel px-4 py-3 text-sm shadow-panel">
      <Megaphone className="mt-0.5 size-5 flex-none text-navy-7" aria-hidden="true" />
      <p className="max-w-5xl">
        Selamat datang di <b>Rencana aksi KSKK</b>. Daftar ini adalah <b>langkah Instrumen</b> yang wajib bagi perangkat daerah Anda, ditambah
        <b> kegiatan khusus OPD</b> yang sudah disahkan Sekretariat (dipantau, tidak masuk nilai KSKK). Pilih dimensi, lalu klik langkah untuk mengisi realisasi dan bukti.
        {data.pelaksanaBelumDitetapkan && " Sebagian langkah belum ditetapkan pelaksananya oleh Sekretariat."}
      </p>
    </div>
  );
  const tidakBerlaku = data.tidakBerlaku.length > 0 && (
    <details className="text-[13px] text-redup">
      <summary className="cursor-pointer">{data.tidakBerlaku.length} langkah tidak berlaku pada tahun kerja {periode.tahun} (mis. RPJMD/Renstra yang mengacu pelantikan Bupati), tidak ditampilkan dan tidak dinilai</summary>
      <ul className="mt-1 list-disc pl-5">
        {data.tidakBerlaku.map((t, i) => <li key={i}>D{t.dimensi} · {t.no ?? "–"} {t.langkah}: {t.alasan}</li>)}
      </ul>
    </details>
  );
  const kepala = dim && (
    <BannerHalaman
      judul={gr ? gr.judul : dim.nama}
      label={gr ? `Rencana aksi · Dimensi ${dim.no}. ${dim.nama}${gr.kode ? ` · Bagian ${gr.kode}` : ""}` : `Rencana aksi · Dimensi ${dim.no}`}
      ikon={createElement(temaDimensi(dim.no).ikon, { className: "size-8", "aria-hidden": true })}
      petak={temaDimensi(dim.no).petak}
    >
      {ringkasan}
    </BannerHalaman>
  );

  const jejak = (
    <nav aria-label="Jejak" className="flex flex-wrap items-center gap-2 text-sm">
      <Link href="/beranda" className="inline-flex items-center gap-1.5 font-semibold text-navy-7 hover:underline"><Home className="size-4" aria-hidden="true" /> Beranda</Link>
      <span className="text-redup">›</span>
      {dim ? <Link href="/rencana-aksi" className="font-semibold text-navy-7 hover:underline">Rencana Aksi KSKK</Link> : <span className="font-bold">Rencana Aksi KSKK</span>}
      {dim && (
        <>
          <span className="text-redup">›</span>
          {gr ? (
            <Link href={`/rencana-aksi?dimensi=${dim.no}` as Route} className="font-semibold text-navy-7 hover:underline">Dimensi {dim.no}. {dim.nama}</Link>
          ) : (
            <span className="font-bold">Dimensi {dim.no}. {dim.nama}</span>
          )}
        </>
      )}
      {gr && (
        <>
          <span className="text-redup">›</span>
          <span className="font-bold">{gr.kode ? `${gr.kode} ` : ""}{gr.judul}</span>
        </>
      )}
    </nav>
  );

  if (!dim) {
    return (
      <div className="space-y-5">
        {jejak}
        <BannerHalaman judul="Rencana aksi KSKK" info={`${langkah.length} langkah · ${perDimensi.length} dimensi · ${semua.jumlah} isian`} />
        <BannerArahan />
        {keterangan}
        <FormImporTemplat opdId={data.opdId} opdNama={data.opdNama ?? "perangkat daerah Anda"} />
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {perDimensi.map((d) => (
            <li key={d.no}>
              <Kartu
                href={`/rencana-aksi?dimensi=${d.no}` as Route}
                tema={temaDimensi(d.no)}
                label={`Dimensi ${d.no}`}
                judul={d.nama}
                r={ringkas(langkah.filter((l) => l.dimensiNo === d.no))}
                info={`${d.jumlah} langkah${d.usulan ? ` · ${d.usulan} usulan kegiatan` : ""} · Koordinator: ${d.koordinator}`}
              />
            </li>
          ))}
        </ol>
        {ringkasan}
        {tidakBerlaku}
      </div>
    );
  }

  const isiDim = langkah.filter((l) => l.dimensiNo === dim.no);

  if (!gr) {
    const daftar = grup.filter((g) => g.dimensiNo === dim.no).map((g) => ({ g, isi: isiDim.filter((l) => l.grup.kunci === g.kunci) }));
    const usulanDim = data.usulan.filter((k) => k.dimensi_no === dim.no);
    return (
      <div className="space-y-5">
        {jejak}
        {kepala}
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[100rem]:grid-cols-4">
          {daftar.map(({ g, isi }) => (
            <li key={g.kunci}>
              <Kartu
                href={urlBagian(dim.no, g.kunci) as Route}
                tema={temaDimensi(dim.no)}
                label={g.jenis === "khusus" ? "Pemantauan · tidak masuk nilai" : `Bagian ${g.kode ?? "–"}`}
                judul={g.judul}
                r={ringkas(isi)}
                info={g.jenis === "khusus" ? `${isi.length} disahkan${usulanDim.length ? ` · ${usulanDim.length} usulan` : ""}` : `${isi.length} langkah · Koordinator: ${dim.koordinator}`}
              />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const isiGr = isiDim.filter((l) => l.grup.kunci === gr.kunci);
  const dasar = urlBagian(dim.no, gr.kunci);
  const buka = typeof sp.buka === "string" ? isiGr.find((l) => l.kunci === sp.buka) : undefined;
  return (
    <div className="space-y-5">
      {jejak}
      {kepala}
      {isiGr.length > 0 ? (
        <ol className="grid gap-2.5">
          {isiGr.map((l) => <BarisLangkah key={l.kunci} l={l} href={`${dasar}&buka=${l.kunci}` as Route} rincian={data.rincian.get(l.kunci)} rekomendasi={rekomendasi.get(l.kunci)?.length} />)}
        </ol>
      ) : gr.jenis === "khusus" ? (
        <p className="text-sm text-redup">Belum ada kegiatan khusus yang disahkan di dimensi ini.</p>
      ) : null}
      {gr.jenis === "khusus" && <KegiatanKhusus data={data} dimensiNo={dim.no} />}
      {buka && (
        <Popup key={buka.kunci} tutupHref={dasar as Route} judul={buka.langkah}>
          <IsiPopup l={buka} data={data} rekomendasi={rekomendasi.get(buka.kunci) ?? []} />
        </Popup>
      )}
    </div>
  );
}

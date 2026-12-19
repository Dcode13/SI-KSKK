import type { Metadata, Route } from "next";
import Link from "next/link";
import { ArrowRight, Plus, Send } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { formatTanggal } from "@/core/lib/tanggal";
import { LABEL_MASALAH, WARNA_MASALAH as WARNA, type StatusMasalah } from "@/modules/koordinator";
import { FormMasalah, FormStatusMasalah, DaftarPembaca, halamanRegister } from "@/modules/koordinator/ui";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Register masalah" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const STATUS: StatusMasalah[] = ["terbuka", "dalam_penanganan", "selesai"];
const AKSI: Record<string, string> = { catat: "Mencatat masalah", ubah: "Mengubah isi", tangani: "Mulai menangani", selesai: "Menandai selesai", "buka-lagi": "Membuka lagi" };
const KOSONG = { id: "", judul: "", penyebab: "", tindakLanjut: "", penanggungJawab: "", tenggat: "", lintasSektor: false, opdIds: [] as string[] };

export default async function HalamanMasalah({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanRegister(sp);
  if (!data.periode) {
    return <div className="space-y-5"><BannerHalaman judul="Register masalah" /><div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan.</div></div>;
  }
  const { dimensi, jumlah, dibuka: m, awal } = data;
  const status = STATUS.find((s) => s === sp.status) ?? null;
  const tampil = data.masalah.filter((x) => (status ? x.status === status : x.status !== "selesai"));
  const url = (s: string | null) => `/masalah?dimensi=${dimensi}${s ? `&status=${s}` : ""}` as Route;
  const dasar = url(status);
  const saringan = [{ kode: null, label: "Belum selesai", n: jumlah.terbuka + jumlah.dalam_penanganan }, ...STATUS.map((s) => ({ kode: s, label: LABEL_MASALAH[s], n: jumlah[s] }))];

  return (
    <div className="space-y-5">
      {data.cakupan.length > 1 && (
        <nav aria-label="Dimensi" className="flex flex-wrap gap-2">
          {data.cakupan.map((n) => (
            <Link key={n} href={`/masalah?dimensi=${n}` as Route} aria-current={n === dimensi ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold ${n === dimensi ? "border-navy bg-navy text-white" : "border-garis-kuat bg-panel hover:bg-cekung"}`}>Dimensi {n}</Link>
          ))}
        </nav>
      )}
      <BannerHalaman judul="Register masalah" label={`Dimensi ${dimensi}`} info={`${jumlah.terbuka + jumlah.dalam_penanganan} masalah belum selesai`}>
        Catat masalah strategis di dimensi Anda, tentukan tindak lanjut, penanggung jawab, dan tenggatnya, lalu kawal sampai selesai. Perangkat daerah terkait <b>ikut melihat</b> isinya di menu Catatan Koordinator.
      </BannerHalaman>

      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Saring status" className="flex flex-wrap gap-2">
          {saringan.map((s) => (
            <Link key={s.label} href={url(s.kode)} aria-current={s.kode === status ? "page" : undefined} className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold ${s.kode === status ? "border-navy bg-navy text-white" : "border-garis-kuat bg-panel hover:bg-cekung"}`}>
              {s.label}<span className={`rounded-full px-1.5 text-[12px] ${s.kode === status ? "bg-white/20" : "bg-cekung"}`}>{s.n}</span>
            </Link>
          ))}
        </nav>
        {jumlah.lewatTenggat > 0 && <span className="text-sm font-bold text-bahaya">{jumlah.lewatTenggat} lewat tenggat</span>}
        <Link href={`${dasar}&baru=1` as Route} scroll={false} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70]"><Plus className="size-5" aria-hidden="true" /> Catat masalah</Link>
      </div>

      {tampil.length === 0 ? (
        <p className={`${panel} p-6 text-sm text-redup`}>{status ? `Tidak ada masalah berstatus ${LABEL_MASALAH[status].toLowerCase()}.` : "Tidak ada masalah yang belum selesai di dimensi ini."}</p>
      ) : (
        <ul className="grid gap-2.5">
          {tampil.map((x) => (
            <li key={x.id}>
              <Link href={`${dasar}&buka=${x.id}` as Route} scroll={false} className={`${panel} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:border-[#9cb6d0]`}>
                <span className="min-w-0 flex-1 basis-72">
                  <b className="block leading-snug text-judul">{x.judul}</b>
                  <span className="text-[13px] text-redup">{x.opd.map((o) => o.singkat).join(", ")} · {x.penanggungJawab ?? "belum ada penanggung jawab"}</span>
                </span>
                <span className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold">
                  {x.lintasSektor && <span className="rounded-md bg-ungu-1 px-2 py-0.5 text-ungu">Lintas sektor</span>}
                  {x.tenggat && x.status !== "selesai" && <span className={`rounded-md px-2 py-0.5 ${x.lewatTenggat ? "bg-bahaya-1 text-bahaya" : "bg-[#eef2f7] text-[#4a617c]"}`}>{x.lewatTenggat ? "Lewat tenggat " : "Tenggat "}{formatTanggal(x.tenggat)}</span>}
                  <span className={`rounded-md px-2 py-0.5 ${WARNA[x.status]}`}>{LABEL_MASALAH[x.status]}</span>
                  <ArrowRight className="size-4 text-redup" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {m ? (
        <Popup key={m.id} tutupHref={dasar} judul={m.judul}>
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-redup">
            <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${WARNA[m.status]}`}>{LABEL_MASALAH[m.status]}</span>
            Dicatat {m.dibuatPada} oleh {m.dibuatOleh}{m.tahun !== data.periode.tahun ? ` · dari tahun kerja ${m.tahun}` : ""}
          </p>
          <h2 className="mt-2 text-[clamp(20px,2.6vw,26px)] font-extrabold leading-tight text-judul">{m.judul}</h2>
          {m.asal && m.tahun === data.periode.tahun && <Link href={`/pantauan?dimensi=${dimensi}&buka=${encodeURIComponent(m.asal)}` as Route} className="mt-1 inline-flex text-sm font-semibold text-navy-7 hover:underline">Lihat langkah asalnya →</Link>}
          {m.status === "selesai" && (
            <dl className="mt-4 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[11em_minmax(0,1fr)]">
              <dt className="text-redup">Perangkat daerah</dt><dd>{m.opd.map((o) => o.nama).join(", ")}</dd>
              <dt className="text-redup">Penyebab</dt><dd className="whitespace-pre-line">{m.penyebab}</dd>
              <dt className="text-redup">Tindak lanjut</dt><dd className="whitespace-pre-line">{m.tindakLanjut}</dd>
              <dt className="text-redup">Penanggung jawab</dt><dd>{m.penanggungJawab}</dd>
              <dt className="text-redup">Hasil penyelesaian</dt><dd className="whitespace-pre-line font-semibold">{m.hasil}</dd>
              <dt className="text-redup">Selesai pada</dt><dd>{m.selesaiPada}</dd>
            </dl>
          )}
          <div className="mt-4"><FormStatusMasalah key={m.status} id={m.id} status={m.status} rencanaLengkap={Boolean(m.tindakLanjut && m.penanggungJawab && m.tenggat)} /></div>
          {m.status !== "selesai" && (
            <div className="mt-5">
              <FormMasalah
                key={m.status}
                dimensiNo={dimensi}
                opd={data.opd}
                awal={{ id: m.id, judul: m.judul, penyebab: m.penyebab, tindakLanjut: m.tindakLanjut ?? "", penanggungJawab: m.penanggungJawab ?? "", tenggat: m.tenggat ?? "", lintasSektor: m.lintasSektor, opdIds: m.opd.map((o) => o.id) }}
              />
            </div>
          )}
          <Link href={`/rekomendasi?masalah=${m.id}` as Route} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md border border-garis-kuat px-4 text-sm font-semibold hover:bg-cekung"><Send className="size-4 text-navy-7" aria-hidden="true" /> Jadikan rekomendasi ke Bupati</Link>
          <h3 className="mt-5 border-t border-garis pt-4 text-sm font-bold">Dibaca oleh perangkat daerah</h3>
          <div className="mt-2"><DaftarPembaca pembaca={data.pembaca} /></div>
          <h3 className="mt-5 border-t border-garis pt-4 text-sm font-bold">Riwayat</h3>
          <ul className="mt-2 space-y-1.5 text-[13px]">
            {data.riwayat.map((h, i) => (
              <li key={i}><span className="text-redup">{h.waktu}</span> · <b>{h.nama ?? "Sistem"}</b>: {AKSI[h.aksi] ?? h.aksi}{h.catatan && <span className="block whitespace-pre-line text-redup">{h.catatan}</span>}</li>
            ))}
          </ul>
        </Popup>
      ) : awal?.sudahAda ? (
        <Popup key="sudah" tutupHref={dasar} judul="Masalah sudah dicatat">
          <p className="text-sm">Langkah ini sudah punya masalah yang belum selesai. <Link href={`${dasar}&buka=${awal.sudahAda}` as Route} className="font-semibold text-navy-7 underline">Buka masalahnya</Link></p>
        </Popup>
      ) : (awal || sp.baru) && (
        <Popup key={awal?.asal ?? "baru"} tutupHref={dasar} judul="Catat masalah">
          <h2 className="mb-4 text-xl font-extrabold text-judul">Catat masalah · Dimensi {dimensi}</h2>
          <FormMasalah dimensiNo={dimensi} opd={data.opd} asal={awal?.asal} awal={awal ? { ...KOSONG, judul: awal.judul, penyebab: awal.penyebab, opdIds: [awal.opdId] } : KOSONG} />
        </Popup>
      )}
    </div>
  );
}

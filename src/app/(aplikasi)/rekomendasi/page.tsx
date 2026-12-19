import type { Metadata, Route } from "next";
import Link from "next/link";
import { ArrowRight, Megaphone, Paperclip, Plus } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { angkaNilai } from "@/components/kskk/ringkas-nilai";
import { formatTanggal } from "@/core/lib/tanggal";
import { LABEL_PERAN, adalahPeran } from "@/core/auth/peran";
import { LABEL_ARAHAN, LABEL_JEJAK, LABEL_URGENSI, type StatusRekomendasi, type Urgensi } from "@/modules/kendali";
import { AlurRekomendasi, FormKirimRekomendasi, FormTindakRekomendasi, halamanRekomendasiBupati, TandaiDilihat } from "@/modules/kendali/ui";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Rekomendasi ke Bupati" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const WARNA_URGENSI: Record<Urgensi, string> = { biasa: "bg-[#eef2f7] text-[#4a617c]", segera: "bg-[#fef3c7] text-waspada", sangat_segera: "bg-bahaya-1 text-bahaya" };
const warnaStatus = (s: StatusRekomendasi, keputusan: string | null) =>
  s === "diputuskan" ? (keputusan === "tolak" ? "bg-bahaya-1 text-bahaya" : "bg-sukses-1 text-sukses") : s === "kajian" ? "bg-[#fef3c7] text-waspada" : s === "diarsipkan" || s === "ditarik" ? "bg-[#eef2f7] text-redup" : "bg-info-1 text-info";
const TEKS = {
  koordinator: { judul: "Rekomendasi ke Bupati", isi: "Usulan kebijakan dari dimensi Anda. Semua rekomendasi sampai ke Bupati melalui Sekda selaku Ketua Tim.", perlu: "Perlu Anda kaji", tindak: "Tindakan Anda", kosong: "Belum ada rekomendasi. Klik Buat rekomendasi untuk mengirim yang pertama." },
  ketua: { judul: "Kotak masuk", isi: "Rekomendasi Koordinator Dimensi yang perlu Anda disposisi sebelum sampai ke Bupati.", perlu: "Menunggu disposisi Anda", tindak: "Disposisi Anda", kosong: "Belum ada rekomendasi dari Koordinator." },
  pengarah: { judul: "Keputusan", isi: "Rekomendasi kebijakan yang diteruskan Sekda untuk Anda putuskan.", perlu: "Menunggu keputusan Anda", tindak: "Keputusan Anda", kosong: "Belum ada rekomendasi yang diteruskan Sekda." },
} as const;

export default async function HalamanRekomendasi({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanRekomendasiBupati(sp);
  if (!data.periode) return <div className="space-y-5"><BannerHalaman judul="Rekomendasi ke Bupati" /><div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan.</div></div>;
  const t = TEKS[data.peran];
  const perlu = data.rekomendasi.filter((r) => r.perlu);
  const lain = data.rekomendasi.filter((r) => !r.perlu);
  const r = data.dibuka;
  const daftar = (judul: string, isi: typeof perlu) =>
    isi.length > 0 && (
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-judul">{judul}</h2>
        <ul className="grid gap-2.5">
          {isi.map((x) => (
            <li key={x.id}>
              <Link href={`/rekomendasi?buka=${x.id}` as Route} scroll={false} className={`${panel} flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:border-[#9cb6d0] ${x.perlu || x.kabar ? "border-l-4 border-l-[#dc2626]" : ""}`}>
                <span className="min-w-0 flex-1 basis-72">
                  <span className={`block leading-snug text-judul ${x.perlu || x.kabar ? "font-extrabold" : "font-semibold"}`}>{x.isu}</span>
                  <span className="text-[13px] text-redup">Dimensi {x.dimensiNo}. {x.dimensiNama} · {x.pengirim}, {x.dikirimPada}</span>
                </span>
                <span className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold">
                  {x.kabar && <span className="rounded-full bg-[#dc2626] px-2 py-0.5 text-white">Kabar baru</span>}
                  {x.urgensi !== "biasa" && <span className={`rounded-md px-2 py-0.5 ${WARNA_URGENSI[x.urgensi]}`}>{LABEL_URGENSI[x.urgensi]}</span>}
                  <span className={`rounded-md px-2 py-0.5 ${warnaStatus(x.status, x.keputusan)}`}>{x.label}</span>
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
      <BannerHalaman judul={t.judul} info={perlu.length ? `${perlu.length} ${t.perlu.toLowerCase()}` : "Tidak ada yang menunggu"}>{t.isi}</BannerHalaman>
      {data.peran === "koordinator" && (
        <Link href={"/rekomendasi?baru=1" as Route} scroll={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70]"><Plus className="size-5" aria-hidden="true" /> Buat rekomendasi</Link>
      )}
      {data.rekomendasi.length === 0 && <p className={`${panel} p-6 text-sm text-redup`}>{t.kosong}</p>}
      {daftar(t.perlu, perlu)}
      {daftar(perlu.length ? "Lainnya" : "Semua rekomendasi", lain)}

      {r ? (
        <Popup key={r.id} tutupHref={"/rekomendasi" as Route} judul={r.isu}>
          {r.kabar && <TandaiDilihat id={r.id} versi={r.versi} />}
          <p className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
            <span className={`rounded-md px-2 py-0.5 ${warnaStatus(r.status, r.keputusan)}`}>{r.label}</span>
            <span className={`rounded-md px-2 py-0.5 ${WARNA_URGENSI[r.urgensi]}`}>Urgensi: {LABEL_URGENSI[r.urgensi].toLowerCase()}</span>
          </p>
          <h2 className="mt-2 text-[clamp(20px,2.6vw,26px)] font-extrabold leading-tight text-judul">{r.isu}</h2>
          <p className="mt-1 text-[13px] text-redup">Dimensi {r.dimensiNo}. {r.dimensiNama} · {r.pengirim}, {r.dikirimPada}</p>
          <div className="mx-auto mt-4 max-w-md"><AlurRekomendasi status={r.status} /></div>
          <h3 className="mt-5 text-sm font-bold text-judul">Usulan kebijakan</h3>
          <p className="mt-1 whitespace-pre-line rounded-xl border border-[#cfe0fb] bg-[#f3f8ff] p-4 text-[15px]">{r.usulan}</p>
          <h3 className="mt-5 text-sm font-bold text-judul">Dasar data saat dikirim <span className="font-normal text-redup">(posisi {formatTanggal(r.dasar.posisi)})</span></h3>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            {([["Capaian dimensi", angkaNilai(r.dasar.capaian)], ["Rata-rata yang dinilai", angkaNilai(r.dasar.rata)], ["Langkah bermasalah", r.dasar.bermasalah], ["Masalah belum selesai", r.dasar.masalahTerbuka]] as const).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-cekung px-2 py-2.5"><dt className="text-[12px] text-redup">{k}</dt><dd className="text-xl font-extrabold text-judul">{v}</dd></div>
            ))}
          </dl>
          {(data.arahan.length > 0 || (data.peran === "ketua" && (r.keputusan === "setuju" || r.keputusan === "setuju_catatan"))) && (
            <>
              <h3 className="mt-5 text-sm font-bold text-judul">Tindak lanjut lewat arahan Sekda</h3>
              {data.arahan.length > 0 && (
                <ul className="mt-2 divide-y divide-garis rounded-xl border border-garis text-sm">
                  {data.arahan.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                      <span className="min-w-0 flex-1 basis-48"><b className="block text-judul">{a.penerima}</b><span className="text-[13px] text-redup">{a.judul} · tenggat {formatTanggal(a.tenggat)}</span></span>
                      <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${a.lewatTenggat ? "bg-bahaya-1 text-bahaya" : a.status === "selesai" ? "bg-sukses-1 text-sukses" : "bg-info-1 text-info"}`}>{a.lewatTenggat ? "Lewat tenggat" : LABEL_ARAHAN[a.status]}</span>
                    </li>
                  ))}
                </ul>
              )}
              {data.peran === "ketua" && r.status === "diputuskan" && (
                <Link href={`/arahan?rekomendasi=${r.id}` as Route} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70]"><Megaphone className="size-5" aria-hidden="true" /> Turunkan sebagai arahan</Link>
              )}
            </>
          )}
          <h3 className="mt-5 text-sm font-bold text-judul">Perjalanan</h3>
          <ol className="mt-2 space-y-3 border-l-2 border-garis pl-4 text-sm">
            {data.jejak.map((j, i) => (
              <li key={i}>
                <p><b>{j.nama}</b> <span className="text-redup">({adalahPeran(j.peran) ? LABEL_PERAN[j.peran] : j.peran}) · {j.waktu}</span></p>
                <p>{LABEL_JEJAK[j.aksi] ?? j.aksi}</p>
                {j.catatan && <p className="mt-1 whitespace-pre-line rounded-md bg-cekung px-3 py-2">{j.catatan}</p>}
                {j.berkas && <a href={`/api/berkas/${j.berkas.id}`} target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1.5 break-all font-semibold text-navy-7 underline"><Paperclip className="size-4 flex-none" aria-hidden="true" />{j.berkas.nama}</a>}
              </li>
            ))}
          </ol>
          {r.aksi.length > 0 &&
            (r.perlu || data.peran !== "koordinator" ? (
              <div className="mt-5"><FormTindakRekomendasi key={r.versi} id={r.id} versi={r.versi} aksi={r.aksi} judul={t.tindak} /></div>
            ) : (
              // Tarik kembali jarang dipakai: dilipat supaya tidak tertekan setelah mengirim.
              <details className="mt-5 text-sm">
                <summary className="cursor-pointer font-semibold text-navy-7">Tarik kembali rekomendasi ini</summary>
                <div className="mt-3"><FormTindakRekomendasi key={r.versi} id={r.id} versi={r.versi} aksi={r.aksi} judul={t.tindak} /></div>
              </details>
            ))}
        </Popup>
      ) : data.peran === "koordinator" && (sp.baru || data.awal) ? (
        <Popup key={data.awal?.masalahId ?? "baru"} tutupHref={"/rekomendasi" as Route} judul="Buat rekomendasi">
          <h2 className="mb-4 text-xl font-extrabold text-judul">Buat rekomendasi ke Bupati</h2>
          <FormKirimRekomendasi dimensi={[...data.dimensi]} awal={data.awal} />
        </Popup>
      ) : null}
    </div>
  );
}

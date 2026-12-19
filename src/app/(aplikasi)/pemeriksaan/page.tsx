import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { formatTanggal } from "@/core/lib/tanggal";
import { BannerArahan } from "@/modules/kendali/ui";
import { LABEL_STATUS, type StatusRealisasi } from "@/modules/penilaian";
import { halamanAntrean } from "@/modules/penilaian/ui";

export const metadata: Metadata = { title: "Pemeriksaan & penetapan" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const STATUS: { kode: StatusRealisasi; label: string }[] = [
  { kode: "diajukan", label: "Menunggu pemeriksaan" },
  { kode: "diperiksa", label: "Sudah diteruskan" },
  { kode: "dikembalikan", label: "Dikembalikan ke OPD" },
  { kode: "terverifikasi", label: "Terverifikasi" },
];
const WARNA_SKOR = (n: number | null) => (n === null ? "text-redup" : n === 100 ? "text-sukses" : n === 50 ? "text-waspada" : "text-bahaya");

export default async function HalamanPemeriksaan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanAntrean();

  if (!data.periode) {
    return (
      <div className="space-y-4">
        <BannerHalaman judul="Pemeriksaan & penetapan" />
        <div className={`${panel} p-6`}>
          <p className="font-semibold">Belum ada periode yang berjalan.</p>
          <p className="mt-1 text-sm text-redup">Mulai periode tahun kerja di menu Master & periode.</p>
        </div>
      </div>
    );
  }

  const sekretaris = data.peran === "sekretaris";
  const judul = sekretaris ? "Penetapan nilai" : "Pemeriksaan berkas";
  const status = STATUS.find((s) => s.kode === sp.status)?.kode ?? (sekretaris ? "diperiksa" : "diajukan");
  const opdId = typeof sp.opd === "string" ? sp.opd : "";
  const dimensi = Number(sp.dimensi) || 0;
  const opdAda = [...new Map(data.isian.map((x) => [x.opdId, x.opdNama])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const dimensiAda = [...new Set(data.isian.map((x) => x.dimensi))].sort((a, b) => a - b);
  const tampil = data.isian.filter((x) => x.status === status && (!opdId || x.opdId === opdId) && (!dimensi || x.dimensi === dimensi));
  const tautan = (s: StatusRealisasi) => {
    const q = new URLSearchParams({ status: s });
    if (opdId) q.set("opd", opdId);
    if (dimensi) q.set("dimensi", String(dimensi));
    return `/pemeriksaan?${q}` as Route;
  };

  return (
    <div className="space-y-5">
      <div>
        <BannerHalaman
          judul={judul}
          info={sekretaris ? `${data.jumlah.diperiksa} isian menunggu penetapan` : `${data.jumlah.diajukan} isian menunggu pemeriksaan`}
        />
        <div className="mt-3 rounded-[10px] border border-[#f8e7cf] bg-[#fff6ea] px-4 py-2.5 text-sm">
          <div className="max-w-5xl">
          {sekretaris ? (
            <>
              Isian yang sudah diperiksa Sekretariat menunggu <b>penetapan nilai</b>. Buka isian, periksa bukti dan usulan ketepatan Sekretariat,
              lalu <b>tetapkan ketepatan akhir</b> (boleh berbeda dari usulan, dengan alasan) atau <b>kembalikan ke Sekretariat</b>. Nilai langkah =
              (kecepatan + ketepatan) / 2. Setelah ditetapkan, isian final dan terkunci.
            </>
          ) : (
            <>
              Buka setiap isian yang diajukan OPD, cocokkan bukti dengan <b>target ketepatan</b>, lalu <b>teruskan ke Sekretaris Tim</b> dengan usulan
              ketepatan 100/50/0, atau <b>kembalikan ke OPD</b> dengan catatan perbaikan. Skor kecepatan dihitung otomatis dari tanggal realisasi.
              Nilai akhir ditetapkan Sekretaris Tim.
            </>
          )}
          </div>
        </div>
      </div>

      <BannerArahan />

      <nav aria-label="Saring status" className="flex flex-wrap gap-2">
        {STATUS.map((s) => (
          <Link
            key={s.kode}
            href={tautan(s.kode)}
            aria-current={s.kode === status ? "page" : undefined}
            className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold ${s.kode === status ? "border-navy bg-navy text-white" : "border-garis-kuat bg-panel hover:bg-cekung"}`}
          >
            {s.label}
            <span className={`rounded-full px-1.5 text-[12px] ${s.kode === status ? "bg-white/20" : "bg-cekung"}`}>{data.jumlah[s.kode as keyof typeof data.jumlah]}</span>
          </Link>
        ))}
      </nav>

      <form method="get" className="flex flex-wrap items-end gap-2 text-sm">
        <input type="hidden" name="status" value={status} />
        <label className="flex flex-col gap-1">
          <span className="text-[13px] text-redup">Perangkat daerah</span>
          <select name="opd" defaultValue={opdId} className="min-h-10 rounded-md border border-garis-kuat bg-panel px-2">
            <option value="">Semua</option>
            {opdAda.map(([id, nama]) => <option key={id} value={id}>{nama}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[13px] text-redup">Dimensi</span>
          <select name="dimensi" defaultValue={dimensi || ""} className="min-h-10 rounded-md border border-garis-kuat bg-panel px-2">
            <option value="">Semua</option>
            {dimensiAda.map((d) => <option key={d} value={d}>Dimensi {d}</option>)}
          </select>
        </label>
        <button type="submit" className="min-h-10 rounded-md border border-garis-kuat bg-panel px-3 font-semibold hover:bg-cekung">Saring</button>
        {(opdId || dimensi > 0) && <Link href={tautan(status)} className="min-h-10 content-center px-2 font-semibold text-navy-7 hover:underline">Hapus saringan</Link>}
      </form>

      {tampil.length === 0 ? (
        <div className={`${panel} p-6 text-sm text-redup`}>
          {status === "diajukan" ? "Tidak ada isian yang menunggu pemeriksaan." : `Belum ada isian berstatus "${LABEL_STATUS[status].toLowerCase()}".`}
          {sekretaris && status === "diperiksa" && data.jumlah.diajukan > 0 && (
            <p className="mt-2 rounded-md border border-[#f8e7cf] bg-[#fff6ea] px-3 py-2 text-tinta">
              Ada <b>{data.jumlah.diajukan} isian</b> yang masih menunggu pemeriksaan <b>Sekretariat</b>. Nilai baru bisa ditetapkan setelah
              Sekretariat membuka isian itu di menu <b>Pemeriksaan berkas</b> dan menekan <b>Teruskan ke Sekretaris Tim</b>.{" "}
              <Link href={tautan("diajukan")} className="font-semibold text-navy-7 hover:underline">Lihat isian yang masih di Sekretariat →</Link>
            </p>
          )}
        </div>
      ) : (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-[56rem] text-sm">
            <thead className="bg-cekung text-left text-[13px] text-redup">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Perangkat daerah</th>
                <th className="px-3 py-2.5 font-semibold">Langkah</th>
                <th className="px-3 py-2.5 font-semibold">Realisasi · batas</th>
                <th className="px-3 py-2.5 text-center font-semibold">Kecepatan</th>
                <th className="px-3 py-2.5 text-center font-semibold">Bukti</th>
                <th className="px-3 py-2.5 font-semibold">{status === "diperiksa" ? "Usulan ketepatan" : status === "terverifikasi" ? "Nilai" : "Diajukan"}</th>
                <th className="px-4 py-2.5"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((x) => (
                <tr key={x.id} className="border-t border-garis align-top">
                  <td className="px-4 py-3 font-semibold">{x.opd}</td>
                  <td className="px-3 py-3">
                    <span className="text-[12px] text-redup">D{x.dimensi} · {x.no ?? "–"}{x.kejadianLabel ? ` · ${x.kejadianLabel}` : ""}</span>
                    <span className="block font-semibold leading-snug">{x.langkah}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {x.dikembalikanSekretaris && <span className="rounded-md bg-bahaya-1 px-1.5 text-[12px] font-bold text-bahaya">Dikembalikan Sekretaris</span>}
                      {x.ulang && !x.dikembalikanSekretaris && <span className="rounded-md bg-ungu-1 px-1.5 text-[12px] font-bold text-ungu">Pengajuan ulang</span>}
                      {x.khususOpd && <span className="rounded-md bg-info-1 px-1.5 text-[12px] font-bold text-info">Pemantauan · tidak dinilai</span>}
                      {x.peringatan > 0 && <span className="rounded-md bg-[#fef3c7] px-1.5 text-[12px] font-bold text-waspada">{x.peringatan} peringatan</span>}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {x.tglRealisasi ? formatTanggal(x.tglRealisasi) : "–"}
                    <span className="block text-[12px] text-redup">batas {x.batas ? formatTanggal(x.batas) : "belum dihitung"}</span>
                  </td>
                  <td className={`px-3 py-3 text-center font-extrabold ${WARNA_SKOR(x.kecepatan)}`}>{x.kecepatan ?? "–"}</td>
                  <td className="px-3 py-3 text-center">
                    <b className={x.bukti < x.butir ? "text-waspada" : "text-sukses"}>{x.bukti}/{x.butir}</b>
                  </td>
                  <td className="px-3 py-3 text-[13px]">
                    {status === "diperiksa" ? (
                      <b className={WARNA_SKOR(x.usulan)}>{x.usulan}</b>
                    ) : status === "terverifikasi" ? (
                      <><b className="text-base text-judul">{x.nilai ?? "–"}</b><span className="block text-redup">ketepatan {x.ketepatanAkhir ?? "–"}{x.dinilai ? "" : " · tidak dinilai"}</span></>
                    ) : (
                      <>{x.diajukanPada}<span className="block text-redup">{x.diajukanOleh}</span></>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/pemeriksaan/${x.id}` as Route} className="inline-flex min-h-9 items-center rounded-md border border-garis-kuat px-3 font-bold hover:bg-cekung">
                      {(x.status === "diajukan" && !sekretaris) || (x.status === "diperiksa" && sekretaris) ? (sekretaris ? "Tetapkan" : "Periksa") : "Lihat"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { notFound } from "next/navigation";
import { formatTanggal } from "@/core/lib/tanggal";
import { dataRekomendasiOpd } from "@/modules/koordinator";
import { DaftarRekomendasi } from "@/modules/koordinator/ui";
import { LencanaJenis } from "@/modules/master/ui";
import { LABEL_STATUS, uraianSelisih, type Skor } from "@/modules/penilaian";
import { FormPemeriksaan, FormPenetapan, halamanPeriksa } from "@/modules/penilaian/ui";

export const metadata: Metadata = { title: "Periksa isian" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ukuran = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const WARNA_SKOR = (n: number | null | undefined) => (n == null ? "text-redup" : n === 100 ? "text-sukses" : n === 50 ? "text-waspada" : "text-bahaya");
const AKSI: Record<string, string> = {
  "simpan-draf": "Menyimpan draf", ajukan: "Mengajukan", tarik: "Menarik pengajuan", "unggah-bukti": "Mengunggah bukti",
  "hapus-bukti": "Melepas bukti", teruskan: "Meneruskan ke Sekretaris", kembalikan: "Mengembalikan ke OPD",
  tetapkan: "Menetapkan nilai", "kembalikan-sekretariat": "Mengembalikan ke Sekretariat",
};

export default async function HalamanPeriksa({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const x = await halamanPeriksa(id);
  if (!x) notFound();

  const sekretaris = x.peran === "sekretaris";
  const rekomendasi = (await dataRekomendasiOpd(x.periode.tahun, x.opdId)).get(x.kunci) ?? [];
  const menunggu = x.status === "diajukan" && !sekretaris;
  const menungguPenetapan = x.status === "diperiksa" && sekretaris;
  const berikutnya = sekretaris ? x.berikutnya.diperiksa : x.berikutnya.diajukan;

  return (
    <div className="space-y-5">
      <nav aria-label="Jejak" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/pemeriksaan" className="font-semibold text-navy-7 hover:underline">{sekretaris ? "Penetapan nilai" : "Pemeriksaan berkas"}</Link>
        <span className="text-redup">›</span>
        <span className="font-bold">{x.opdNama}</span>
      </nav>

      <BannerHalaman
        judul={`${x.langkah.no ? `${x.langkah.no}. ` : ""}${x.langkah.nama}${x.kejadianLabel ? ` · ${x.kejadianLabel}` : ""}`}
        label={`${x.opdNama} · Dimensi ${x.dimensi.no}. ${x.dimensi.nama}${x.subbab ? ` · ${x.subbab}` : ""}`}
      >
        <p>
          Status: <b className="text-tinta">{LABEL_STATUS[x.status]}</b>
          {x.diajukanPada && <> · diajukan {x.diajukanPada}{x.diajukanOleh ? ` oleh ${x.diajukanOleh}` : ""}</>}
        </p>
      </BannerHalaman>

      {menunggu && x.catatanKembali && (
        <div className="rounded-[10px] border border-[#d9ccf5] bg-ungu-1 px-4 py-2.5 text-sm">
          <b className="text-ungu">Pengajuan ulang.</b> Catatan pengembalian sebelumnya: <span className="whitespace-pre-line">{x.catatanKembali}</span>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <section className={`${panel} p-5`}>
          <h2 className="text-base font-bold">Ukuran dari Instrumen</h2>
          <dl className="mt-3 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[11em_minmax(0,1fr)]">
            {x.langkah.variabel && (<><dt className="text-redup">Variabel / sub-indikator</dt><dd className="whitespace-pre-line">{x.langkah.variabel}</dd></>)}
            <dt className="text-redup">Sumber langkah</dt>
            <dd>{x.langkah.sumber === "khusus" ? <span className="font-semibold">Kegiatan khusus OPD (disahkan Sekretariat) · pemantauan, usulan ketepatan tidak masuk nilai KSKK</span> : "Langkah Instrumen"}</dd>
            <dt className="text-redup">Batas waktu</dt>
            <dd>
              {x.batas ? <b className="text-oranye-7">{formatTanggal(x.batas)}</b> : x.langkah.jenisBatas ? <LencanaJenis jenis={x.langkah.jenisBatas} /> : "–"}
              {x.langkah.batasTeks && <span className="ml-2 text-[13px] text-redup">{x.langkah.batasTeks}</span>}
            </dd>
            <dt className="text-redup">Target ketepatan</dt>
            <dd>
              <span className="block whitespace-pre-line rounded-md bg-[#fff6ea] px-2 py-1 font-semibold">{x.langkah.target ?? "–"}</span>
            </dd>
          </dl>

          <DaftarRekomendasi daftar={rekomendasi} />

          <h2 className="mt-6 text-base font-bold">Isian perangkat daerah</h2>
          <dl className="mt-3 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[11em_minmax(0,1fr)]">
            <dt className="text-redup">Tanggal realisasi</dt>
            <dd>
              <b>{x.tglRealisasi ? formatTanggal(x.tglRealisasi) : "–"}</b>
              {x.kecepatan && (
                <span className="ml-2">
                  Skor kecepatan <b className={WARNA_SKOR(x.kecepatan.skor)}>{x.kecepatan.skor}</b> <span className="text-redup">({uraianSelisih(x.kecepatan.selisih)})</span>
                </span>
              )}
            </dd>
            {x.tautan && (
              <>
                <dt className="text-redup">Tautan bukti</dt>
                <dd><a href={x.tautan} target="_blank" rel="noopener noreferrer" className="break-all text-navy-7 underline">{x.tautan}</a> <span className="text-[12px] text-redup">(situs luar)</span></dd>
              </>
            )}
            <dt className="text-redup">Keterangan OPD</dt>
            <dd className="whitespace-pre-line">{x.keterangan ?? "–"}</dd>
          </dl>

          <h3 className="mt-5 text-sm font-bold">Bukti dokumen · {x.butir.filter((b) => b.berkas).length} dari {x.butir.length} butir</h3>
          <ul className="mt-2 grid gap-1.5">
            {x.butir.map((b) => (
              <li key={b.no} className={`flex flex-wrap items-center gap-2.5 rounded-lg border px-2.5 py-2 text-sm ${b.berkas ? "border-[#9fd8b4] bg-[#f6fdf8]" : "border-dashed border-[#e3a5a5] bg-bahaya-1/40"}`}>
                <span className={`grid size-6 flex-none place-items-center rounded-full text-[12px] font-bold ${b.berkas ? "bg-sukses text-white" : "bg-bahaya text-white"}`}>{b.berkas ? "✓" : "!"}</span>
                <span className="min-w-0 flex-1">
                  <b className="block">{b.nama}</b>
                  {b.berkas ? (
                    <a href={`/api/berkas/${b.berkas.id}`} target="_blank" rel="noopener" className="break-all text-[13px] text-navy-7 underline">
                      Buka {b.berkas.nama} · {ukuran(b.berkas.ukuran)}
                    </a>
                  ) : (
                    <span className="text-[13px] font-semibold text-bahaya">Tidak diunggah</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-5">
          {x.peringatan.length > 0 && (
            <section className="rounded-xl border border-[#f3d48b] bg-[#fffbeb] p-4">
              <h2 className="text-sm font-bold text-waspada">Pemeriksaan otomatis</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {x.peringatan.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </section>
          )}

          <section className={`${panel} p-5`}>
            <h2 className="text-base font-bold">{sekretaris ? "Penetapan nilai" : "Keputusan Sekretariat"}</h2>
            {x.penetapan ? (
              <div className="mt-3 space-y-2 text-sm">
                <p className="flex items-baseline gap-2">
                  <b className="text-sukses">Terverifikasi</b>
                  <span className="text-redup">{x.penetapan.pada}{x.penetapan.oleh ? ` oleh ${x.penetapan.oleh}` : ""}</span>
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <span className="rounded-lg bg-cekung px-2 py-2"><span className="block text-[12px] text-redup">Kecepatan</span><b className={`text-lg ${WARNA_SKOR(x.penetapan.skorKecepatan)}`}>{x.penetapan.skorKecepatan ?? "–"}</b></span>
                  <span className="rounded-lg bg-cekung px-2 py-2"><span className="block text-[12px] text-redup">Ketepatan</span><b className={`text-lg ${WARNA_SKOR(x.penetapan.ketepatan)}`}>{x.penetapan.ketepatan ?? "–"}</b></span>
                  <span className="rounded-lg bg-[#edf3f9] px-2 py-2"><span className="block text-[12px] text-redup">Nilai langkah</span><b className="text-lg text-judul">{x.penetapan.nilai ?? "–"}</b></span>
                </div>
                {!x.penetapan.dinilai && <p className="text-[13px] font-semibold text-waspada">Kegiatan khusus OPD: pemantauan, tidak masuk nilai KSKK.</p>}
                {x.penetapan.catatan && <p className="whitespace-pre-line rounded-md bg-cekung px-3 py-2">{x.penetapan.catatan}</p>}
                <p className="text-[12px] text-redup">Usulan Sekretariat: {x.usulan ?? "–"}{x.catatanPeriksa ? ` · ${x.catatanPeriksa}` : ""}</p>
              </div>
            ) : menungguPenetapan ? (
              <div className="mt-3 space-y-3">
                <div className="rounded-lg border border-garis bg-cekung px-3 py-2 text-sm">
                  Usulan Sekretariat: <b className={WARNA_SKOR(x.usulan)}>{x.usulan ?? "–"}</b>
                  <span className="text-redup">{x.diperiksaOleh ? ` · ${x.diperiksaOleh}` : ""}{x.diperiksaPada ? `, ${x.diperiksaPada}` : ""}</span>
                  {x.catatanPeriksa && <span className="mt-1 block whitespace-pre-line">{x.catatanPeriksa}</span>}
                </div>
                <FormPenetapan
                  realisasiId={x.id}
                  usulan={(x.usulan ?? 100) as Skor}
                  kecepatan={(x.kecepatan?.skor ?? null) as Skor | null}
                  dinilai={x.dinilai}
                />
              </div>
            ) : menunggu ? (
              <div className="mt-3 space-y-3">
                {x.catatanSekretaris && (
                  <p className="rounded-lg border border-[#f3c2c2] bg-bahaya-1 px-3 py-2 text-sm">
                    <b className="text-bahaya">Dikembalikan Sekretaris:</b> <span className="whitespace-pre-line">{x.catatanSekretaris}</span>
                  </p>
                )}
                <FormPemeriksaan realisasiId={x.id} usulanSistem={x.usulanSistem} />
              </div>
            ) : (
              <div className="mt-3 space-y-2 text-sm">
                {x.status === "dikembalikan" ? (
                  <p><b className="text-bahaya">Dikembalikan ke OPD</b>{x.diperiksaPada ? ` · ${x.diperiksaPada}` : ""}{x.diperiksaOleh ? ` oleh ${x.diperiksaOleh}` : ""}</p>
                ) : x.status === "diajukan" ? (
                  <p><b>Menunggu pemeriksaan Sekretariat.</b></p>
                ) : (
                  <p>
                    <b>Diteruskan ke Sekretaris Tim</b>{x.diperiksaPada ? ` · ${x.diperiksaPada}` : ""}{x.diperiksaOleh ? ` oleh ${x.diperiksaOleh}` : ""}.
                    Usulan ketepatan <b className={WARNA_SKOR(x.usulan)}>{x.usulan ?? "–"}</b>. Menunggu penetapan Sekretaris.
                  </p>
                )}
                {x.status === "dikembalikan" && x.catatanKembali && <p className="whitespace-pre-line rounded-md bg-cekung px-3 py-2">{x.catatanKembali}</p>}
                {x.status === "diperiksa" && x.catatanPeriksa && <p className="whitespace-pre-line rounded-md bg-cekung px-3 py-2">{x.catatanPeriksa}</p>}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-3 border-t border-garis pt-3 text-sm">
              <Link href="/pemeriksaan" className="font-semibold text-navy-7 hover:underline">← Kembali ke antrean</Link>
              {berikutnya && <Link href={`/pemeriksaan/${berikutnya}` as Route} className="font-semibold text-navy-7 hover:underline">{sekretaris ? "Tetapkan berikutnya →" : "Periksa berikutnya →"}</Link>}
            </div>
          </section>

          <section className={`${panel} p-5`}>
            <h2 className="text-sm font-bold">Riwayat</h2>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {x.riwayat.map((h, i) => (
                <li key={i}>
                  <span className="text-redup">{h.waktu}</span> · <b>{h.nama ?? "Sistem"}</b>: {AKSI[h.aksi] ?? h.aksi}
                  {h.catatan && <span className="block whitespace-pre-line text-redup">{h.catatan}</span>}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

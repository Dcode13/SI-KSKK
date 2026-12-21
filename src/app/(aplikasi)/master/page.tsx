import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { formatTanggal } from "@/core/lib/tanggal";
import { FormPeriode, FormPeristiwa, FormUbahTahun, halamanMaster, hapusPeristiwaAction, LencanaPeriode, mulaiPeriodeAction, TombolAksi, tutupPeriodeAction } from "@/modules/master/ui";

export const metadata: Metadata = { title: "Master & periode" };

const panel = "rounded-xl border border-garis bg-panel p-5 shadow-panel md:p-6";

export default async function HalamanMaster() {
  const { periode, dimensi, opd, berlaku, peristiwa, tahunBerjalan } = await halamanMaster();
  const tahunIni = new Date().getFullYear();
  const usulan = periode.length ? Math.max(...periode.map((p) => p.tahun)) + 1 : tahunIni;
  // Usulan tahun untuk "Ubah tahun": tahun kalender sekarang bila belum dipakai periode lain.
  const usulanPindah = (tahun: number) => (periode.some((p) => p.tahun === tahunIni) ? tahun : tahunIni);

  return (
    <div className="space-y-5">
      <BannerHalaman judul="Master & periode">
        <p className="max-w-4xl">
          Data acuan Tim Pengendali KSKK. Periode adalah tahun kerja: dalam tahun kerja 2027, langkah &quot;N-1&quot; menyangkut TA 2028,
          &quot;tahun berjalan&quot; TA 2027, dan &quot;setelah TA berakhir&quot; TA 2026.
        </p>
      </BannerHalaman>

      <section className={panel}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Periode tahun kerja</h2>
          <p className="text-sm text-redup">
            Katalog berlaku:{" "}
            {berlaku ? <Link className="font-semibold text-navy-7 underline" href={`/master/katalog/${berlaku.id}` as Route}>{berlaku.nama}</Link> : <b className="text-bahaya">belum ada</b>}
          </p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-garis bg-cekung text-left text-[13px] text-redup">
                <th className="px-3 py-2.5 font-semibold">Tahun</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Katalog Instrumen</th>
                <th className="px-3 py-2.5 font-semibold"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {periode.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-4 text-redup">Belum ada periode.</td></tr>
              )}
              {periode.map((p) => (
                <tr key={p.tahun} className="border-b border-[#f0f3f6] align-top last:border-0">
                  <td className="px-3 py-3 font-bold">{p.tahun}</td>
                  <td className="px-3 py-3"><LencanaPeriode status={p.status} /></td>
                  <td className="px-3 py-3">
                    {p.katalog_nama ?? <span className="text-redup">Belum diikat. Diikat ke katalog berlaku saat periode dimulai.</span>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-start gap-2">
                      {p.status === "persiapan" && (
                        <TombolAksi aksi={mulaiPeriodeAction} nama="tahun" nilai={String(p.tahun)} label="Mulai periode" konfirmasi={`Ya, mulai ${p.tahun}`} />
                      )}
                      {p.status === "berjalan" && (
                        <TombolAksi aksi={tutupPeriodeAction} nama="tahun" nilai={String(p.tahun)} label="Tutup periode" konfirmasi={`Ya, tutup ${p.tahun}`} variant="bahaya" />
                      )}
                      {p.status !== "ditutup" && <FormUbahTahun tahun={p.tahun} usulan={usulanPindah(p.tahun)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 border-t border-garis pt-4">
          <FormPeriode usulan={usulan} />
          <p className="mt-2 text-[13px] text-redup">Saat dimulai, periode diikat ke katalog Instrumen yang berlaku dan tidak berubah sampai ditutup. Hanya satu periode yang boleh berjalan. Periode yang telanjur dibuat dengan tahun salah bisa dipindah lewat &quot;Ubah tahun&quot; selama belum ditutup.</p>
        </div>
      </section>

      <section className={panel}>
        <h2 className="text-lg font-bold">Tanggal peristiwa kabupaten</h2>
        <p className="mt-1 max-w-3xl text-[13px] text-redup">
          Acuan batas waktu relatif di katalog, mis. &quot;15 hari setelah KDH dilantik&quot;. Setelah tanggal dicatat, batas langkah dihitung otomatis.
          Langkah yang batasnya tidak jatuh di tahun kerja berjalan{tahunBerjalan ? ` (${tahunBerjalan})` : ""} dianggap <b>tidak berlaku tahun ini</b>:
          tidak tampil di daftar OPD dan tidak dinilai.
        </p>
        <ul className="mt-4 divide-y divide-garis">
          {peristiwa.map((p) => (
            <li key={p.kunci} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <div>
                <b className="text-judul">{p.label}</b>
                <p className="text-[13px] text-redup">{p.keterangan} Dipakai {p.dipakai} langkah katalog berlaku.</p>
                {tahunBerjalan && p.tanggal.length > 0 && p.dipakai > 0 && (
                  <p className="mt-1 text-[13px]">
                    Tahun kerja {tahunBerjalan}: <b className="text-sukses">{p.berlakuTahunIni} berlaku</b>
                    {p.tidakBerlakuTahunIni > 0 && <> · <b className="text-redup">{p.tidakBerlakuTahunIni} tidak berlaku</b></>}
                  </p>
                )}
                {p.tanggal.length === 0 && p.dipakai > 0 && <p className="mt-1 text-[13px] font-semibold text-waspada">Belum dicatat: {p.dipakai} langkah menunggu tanggal ini.</p>}
              </div>
              <div className="space-y-2">
                {p.tanggal.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-md bg-cekung px-3 py-2 text-sm">
                    <b>{formatTanggal(t.tanggal)}</b>
                    <span className="flex-1 text-[12px] text-redup">{t.catatan ?? ""}{t.dicatat_oleh_nama ? ` · dicatat ${t.dicatat_oleh_nama}` : ""}</span>
                    <TombolAksi aksi={hapusPeristiwaAction} nama="id" nilai={t.id} label="Hapus" konfirmasi="Ya, hapus" variant="garis" />
                  </div>
                ))}
                <FormPeristiwa kunci={p.kunci} label={p.label} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="text-lg font-bold">Dimensi dan koordinator</h2>
          <p className="mt-1 text-[13px] text-redup">Lampiran Keputusan Bupati SK.104.V.2026.</p>
          <ol className="mt-3 divide-y divide-[#f0f3f6] text-sm">
            {dimensi.map((d) => (
              <li key={d.no} className="flex justify-between gap-3 py-2">
                <span><b className="mr-1.5 text-judul">{d.no}.</b>{d.nama}</span>
                <span className="text-right text-redup">{d.koordinator ?? "–"}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className={panel}>
          <h2 className="text-lg font-bold">Perangkat daerah · {opd.length}</h2>
          <p className="mt-1 text-[13px] text-redup">Penambahan dan perubahan OPD menyusul di tahap berikutnya.</p>
          <ul className="mt-3 grid gap-x-4 text-sm sm:grid-cols-2">
            {opd.map((o) => (
              <li key={o.id} className="border-b border-[#f0f3f6] py-1.5">{o.nama}{!o.aktif && <span className="ml-2 text-redup">(nonaktif)</span>}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

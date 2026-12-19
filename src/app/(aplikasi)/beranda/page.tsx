import { createElement } from "react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, MessageSquareText, Send } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { GrafikKabupaten, type DataGrafikKabupaten } from "@/components/kskk/grafik-kabupaten";
import { GrafikNilaiOpd } from "@/components/kskk/grafik-nilai";
import { temaDimensi } from "@/components/kskk/tema-dimensi";
import { angkaMenu } from "@/components/layout/angka-menu";
import { IKON_MENU } from "@/components/layout/ikon-menu";
import { MENU, RINGKAS_MENU } from "@/components/layout/menu";
import { cakupanAktif } from "@/core/auth/peran";
import { requireUser } from "@/core/auth/saat-ini";
import { hariIniWita } from "@/core/lib/tanggal";
import { BannerArahan } from "@/modules/kendali/ui";
import { dataCatatanOpd, PERAN_BACA_CATATAN } from "@/modules/koordinator";
import { dataPeringkatSendiri, dataRekapNilai, PERAN_REKAP, type Kategori } from "@/modules/penilaian";
import { halamanRencanaAksi, nilaiDariLangkah } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Beranda" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";

type Rekap = Exclude<Awaited<ReturnType<typeof dataRekapNilai>>, { periode: null }>;

/** Hanya angka yang digambar yang dikirim ke peramban. */
function grafikDari(r: Rekap): DataGrafikKabupaten {
  const skor = (d: { capaian: number; rata: number | null; kategoriRata: Kategori | null; langkahDihitung: number; langkahSemua: number }) => ({ capaian: d.capaian, rata: d.rata, kategoriRata: d.kategoriRata, dihitung: d.langkahDihitung, semua: d.langkahSemua });
  return {
    capaian: r.capaianKabupaten,
    rata: r.rataKabupaten,
    kategori: r.kategoriKabupaten,
    kemajuan: r.kemajuan,
    dimensi: r.dimensi.flatMap((d) => (d.capaian === null ? [] : [{ no: d.no, nama: d.nama, capaian: d.capaian, rata: d.rata }])),
    opd: r.baris.map((b) => ({
      id: b.opdId, nama: b.nama, capaian: b.hasil.capaian, rata: b.hasil.rata, kategoriRata: b.hasil.kategoriRata,
      dihitung: b.hasil.dimensi.reduce((n, d) => n + d.langkahDihitung, 0), semua: b.hasil.dimensi.reduce((n, d) => n + d.langkahSemua, 0),
      dimensi: b.hasil.dimensi.map((d) => ({ no: d.dimensiNo, ...skor(d) })),
    })),
  };
}

export default async function Beranda() {
  const u = await requireUser();
  const { opdIds } = cakupanAktif(u);
  // Pemberitahuan peran OPD: masalah tetap diingatkan sampai selesai, walau sudah dibaca.
  const peranOpd = opdIds.length > 0 && (PERAN_BACA_CATATAN as readonly string[]).includes(u.peranAktif);
  const hariIni = hariIniWita();
  // Semua data diambil serentak. Grafik penilaian hanya memuat OPD pengguna sendiri: halamanRencanaAksi
  // mengambil OPD dari sesinya. Peran Tim yang berhak atas rekap melihat grafik semua OPD.
  const [[catatan, rencana, peringkat], rekap, angka] = await Promise.all([
    peranOpd ? Promise.all([dataCatatanOpd(u, hariIni), halamanRencanaAksi(), dataPeringkatSendiri(u, hariIni)]) : ([null, null, null] as const),
    (PERAN_REKAP as readonly string[]).includes(u.peranAktif) ? dataRekapNilai(u, hariIni) : null,
    peranOpd ? null : angkaMenu(u),
  ]);
  const terbuka = catatan?.periode ? catatan.masalah.filter((m) => m.status !== "selesai").length : 0;
  const baru = catatan?.periode ? [...catatan.masalah, ...catatan.rekomendasi].filter((x) => x.tanda).length : 0;
  const kabar = [terbuka && `${terbuka} masalah yang belum selesai`, baru && `${baru} catatan yang belum dibaca`].filter(Boolean).join(" dan ");
  const menunggu = angka?.["/rekomendasi"] ?? 0;
  const siap = MENU[u.peranAktif].filter((m) => m.uji);

  return (
    <div className="space-y-5">
      <BannerHalaman judul="Beranda KSKK" />
      <BannerArahan />

      {kabar && (
        <Link href="/catatan" className="flex items-center gap-3 rounded-xl border border-[#cfe0fb] bg-[#f3f8ff] px-5 py-3.5 text-sm shadow-panel hover:border-[#9cb6d0]">
          <MessageSquareText className="size-5 flex-none text-[#1d4ed8]" aria-hidden="true" />
          <span className="flex-1">Ada <b>{kabar}</b> dari Koordinator Dimensi untuk perangkat daerah Anda.</span>
          <span className="inline-flex items-center gap-1 font-bold text-navy-7">Lihat <ArrowRight className="size-4" aria-hidden="true" /></span>
        </Link>
      )}

      {menunggu > 0 && (
        <Link href={"/rekomendasi" as Route} className="flex items-center gap-3 rounded-xl border border-[#f3d48b] bg-[#fffbeb] px-5 py-3.5 text-sm shadow-panel hover:border-[#d97706]">
          <Send className="size-5 flex-none text-[#b45309]" aria-hidden="true" />
          <span className="flex-1"><b>{menunggu} rekomendasi kebijakan</b> {u.peranAktif === "koordinator" ? "punya kabar baru atau perlu Anda kaji." : u.peranAktif === "ketua" ? "menunggu disposisi atau membawa kabar dari Bupati." : "menunggu keputusan Anda."}</span>
          <span className="inline-flex items-center gap-1 font-bold text-navy-7">Buka <ArrowRight className="size-4" aria-hidden="true" /></span>
        </Link>
      )}

      <section>
        <h2 className="mb-3 text-lg font-extrabold text-judul">Mau mengerjakan apa?</h2>
        {siap.length === 0 ? (
          <p className={`${panel} p-5 text-sm text-redup`}>Belum ada menu yang selesai untuk peran ini.</p>
        ) : (
          <ul className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${siap.length === 5 ? "min-[100rem]:grid-cols-5" : "min-[100rem]:grid-cols-4"}`}>
            {siap.map((m, i) => {
              const tema = temaDimensi(i + 1);
              return (
                <li key={m.label}>
                  <Link href={m.href} className={`group flex h-full gap-4 rounded-2xl border bg-linear-to-br from-white via-white p-5 shadow-panel transition hover:-translate-y-0.5 hover:shadow-lg ${tema.kartu}`}>
                    <span className={`grid size-16 flex-none place-items-center rounded-2xl bg-linear-to-br text-white shadow-md ${tema.petak}`}>
                      {createElement(IKON_MENU[m.href] ?? ClipboardCheck, { className: "size-8", "aria-hidden": true })}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col items-start">
                      <b className="text-[19px] font-extrabold leading-tight text-judul">{m.label}</b>
                      <span className="mt-1.5 mb-3 text-sm text-redup">{RINGKAS_MENU[m.href]}</span>
                      <span className={`mt-auto inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-bold ${tema.tombol}`}>
                        Buka <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {rencana?.periode && (
        <GrafikNilaiOpd
          opdNama={rencana.opdNama ?? ""}
          namaDimensi={Object.fromEntries(rencana.dimensi.map((d) => [d.no, d.nama]))}
          peringkat={peringkat}
          {...nilaiDariLangkah(rencana.langkah, rencana.hariIni)}
        />
      )}

      {rekap?.periode && <GrafikKabupaten data={grafikDari(rekap)} />}
    </div>
  );
}

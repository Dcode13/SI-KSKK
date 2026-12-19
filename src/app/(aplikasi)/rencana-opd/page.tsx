import type { Metadata, Route } from "next";
import Link from "next/link";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { formatTanggal } from "@/core/lib/tanggal";
import { FormPutusan, halamanKegiatanSekretariat } from "@/modules/rencana-opd/ui";

export const metadata: Metadata = { title: "Kegiatan khusus OPD" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const STATUS = [
  { kode: "diajukan", label: "Menunggu pengesahan" },
  { kode: "disahkan", label: "Disahkan" },
  { kode: "dikembalikan", label: "Dikembalikan" },
  { kode: "draf", label: "Draf di OPD" },
] as const;

export default async function HalamanKegiatanKhusus({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanKegiatanSekretariat();
  if (!data.periode) {
    return (
      <div className="space-y-4">
        <BannerHalaman judul="Kegiatan khusus OPD" />
        <div className={`${panel} p-6 text-sm`}>Belum ada periode yang berjalan. Mulai periode tahun kerja di menu Master & periode.</div>
      </div>
    );
  }
  const status = STATUS.find((s) => s.kode === sp.status)?.kode ?? "diajukan";
  const tampil = data.kegiatan.filter((k) => k.status === status);

  return (
    <div className="space-y-5">
      <div>
        <BannerHalaman judul="Kegiatan khusus OPD" info={`${data.jumlah.diajukan} menunggu pengesahan`} />
        <div className="mt-3 rounded-[10px] border border-[#f8e7cf] bg-[#fff6ea] px-4 py-2.5 text-sm">
          <div className="max-w-5xl">
          Rencana aksi setiap OPD berkerangka <b>Instrumen</b>: langkah Instrumen otomatis menjadi kewajiban OPD dan dinilai dengan
          batas Instrumen. Di sini Sekretariat mengesahkan <b>kegiatan khusus</b> yang diusulkan OPD (program teknis di luar Instrumen). Kegiatan khusus
          <b> dipantau saja, tidak masuk nilai KSKK</b>. Periksa apakah kegiatannya memang tidak ada di Instrumen, batasnya wajar, dan
          targetnya bisa dibuktikan. Setelah disahkan, batas dan target terkunci.
          </div>
        </div>
      </div>

      <nav aria-label="Saring status" className="flex flex-wrap gap-2">
        {STATUS.map((s) => (
          <Link
            key={s.kode}
            href={`/rencana-opd?status=${s.kode}` as Route}
            aria-current={s.kode === status ? "page" : undefined}
            className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold ${s.kode === status ? "border-navy bg-navy text-white" : "border-garis-kuat bg-panel hover:bg-cekung"}`}
          >
            {s.label}
            <span className={`rounded-full px-1.5 text-[12px] ${s.kode === status ? "bg-white/20" : "bg-cekung"}`}>{data.jumlah[s.kode]}</span>
          </Link>
        ))}
      </nav>

      {tampil.length === 0 ? (
        <div className={`${panel} p-6 text-sm text-redup`}>Tidak ada kegiatan khusus dengan status ini.</div>
      ) : (
        <ul className="grid gap-3">
          {tampil.map((k) => (
            <li key={k.id} className={`${panel} grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_22rem]`}>
              <div className="text-sm">
                <p className="text-[13px] text-redup">{k.opdNama} · Dimensi {k.dimensiNo}. {k.dimensiNama}{k.kode ? ` · ${k.kode}` : ""}</p>
                <b className="mt-0.5 block text-base leading-snug text-judul">{k.langkah}</b>
                <dl className="mt-2 grid gap-x-3 gap-y-1 sm:grid-cols-[9em_minmax(0,1fr)]">
                  {k.variabel && (<><dt className="text-redup">Variabel</dt><dd>{k.variabel}</dd></>)}
                  <dt className="text-redup">Batas waktu</dt><dd><b>{formatTanggal(k.batas)}</b></dd>
                  <dt className="text-redup">Target ketepatan</dt><dd>{k.target}</dd>
                  <dt className="text-redup">Sumber bukti</dt><dd>{k.sumberBukti ?? "–"}</dd>
                  {k.diajukanPada && (<><dt className="text-redup">Diajukan</dt><dd>{k.diajukanPada}{k.dibuatOleh ? ` · disusun ${k.dibuatOleh}` : ""}</dd></>)}
                  {k.catatan && (<><dt className="text-redup">Catatan</dt><dd>{k.catatan}</dd></>)}
                </dl>
              </div>
              <div>{k.status === "diajukan" ? <FormPutusan id={k.id} /> : null}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

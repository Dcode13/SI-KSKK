import type { Metadata, Route } from "next";
import Link from "next/link";
import { Building2, PowerOff, Settings2, UserRoundX, Plus } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { FormTambahOpd, halamanOpd, KelolaOpd } from "@/modules/opd/ui";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Kelola OPD" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";
const TUTUP = "/opd" as Route;

export default async function HalamanOpd({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { opd, jumlah } = await halamanOpd();
  const dipilih = opd.find((o) => o.id === sp.kelola);
  const ringkas = [
    { ikon: Building2, label: "OPD aktif", isi: jumlah.aktif },
    { ikon: UserRoundX, label: "Aktif, belum punya akun", isi: jumlah.tanpaAkun },
    { ikon: PowerOff, label: "Nonaktif", isi: jumlah.nonaktif },
  ];
  const daftar = (judul: string, isi: typeof opd) =>
    isi.length > 0 && (
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-judul">{judul}</h2>
        <ul className="grid gap-2.5 lg:grid-cols-2 min-[100rem]:grid-cols-3">
          {isi.map((o) => (
            <li key={o.id} className={`${panel} flex items-center gap-3 px-4 py-3 ${o.aktif ? "" : "bg-cekung"}`}>
              <span className={`grid size-10 flex-none place-items-center rounded-xl text-white ${o.aktif ? "bg-linear-to-br from-[#3b82f6] to-[#1d4ed8]" : "bg-[#94a3b8]"}`}><Building2 className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <b className={`block text-sm leading-snug ${o.aktif ? "text-judul" : "text-redup"}`}>{o.nama}</b>
                <span className="text-[13px] text-redup">{o.singkatan ?? "tanpa singkatan"} · {o.akun ? `${o.akun} akun` : <span className="text-waspada">belum ada akun</span>}</span>
              </span>
              <Link href={`/opd?kelola=${o.id}` as Route} scroll={false} aria-label={`Kelola ${o.nama}`} className="inline-flex min-h-9 flex-none items-center gap-1.5 rounded-md border border-garis-kuat bg-panel px-3 text-[13px] font-semibold hover:bg-cekung"><Settings2 className="size-4" aria-hidden="true" /> Kelola</Link>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="space-y-5">
      <BannerHalaman judul="Kelola OPD" info={`${jumlah.aktif} OPD aktif`}>Daftar perangkat daerah yang wajib melaksanakan dan dinilai KSKK.</BannerHalaman>
      <section className={`${panel} flex flex-wrap items-center gap-x-10 gap-y-4 px-5 py-4`}>
        {ringkas.map((r) => (
          <div key={r.label} className="flex items-center gap-3">
            <span className="grid size-10 flex-none place-items-center rounded-full bg-[#e6edf5] text-navy-7"><r.ikon className="size-5" aria-hidden="true" /></span>
            <span><span className="block text-[13px] text-redup">{r.label}</span><b className="text-lg leading-tight text-judul">{r.isi}</b></span>
          </div>
        ))}
        <Link href={"/opd?tambah=1" as Route} scroll={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70] md:ml-auto"><Plus className="size-5" aria-hidden="true" /> Tambah OPD</Link>
      </section>
      {opd.length === 0 && <p className={`${panel} p-6 text-sm text-redup`}>Belum ada perangkat daerah. Klik Tambah OPD, lalu tempel daftar resminya.</p>}
      {daftar("Perangkat daerah aktif", opd.filter((o) => o.aktif))}
      {daftar("Nonaktif", opd.filter((o) => !o.aktif))}

      {sp.tambah && (
        <Popup key="tambah" tutupHref={TUTUP} judul="Tambah OPD">
          <h2 className="mb-4 text-xl font-extrabold text-judul">Tambah OPD</h2>
          <FormTambahOpd kodeTerpakai={opd.map((o) => o.kode)} />
        </Popup>
      )}
      {dipilih && (
        <Popup key={dipilih.id} tutupHref={TUTUP} judul={`Kelola ${dipilih.nama}`}>
          <h2 className="mb-4 text-xl font-extrabold text-judul">{dipilih.nama}</h2>
          <KelolaOpd opd={dipilih} />
        </Popup>
      )}
    </div>
  );
}

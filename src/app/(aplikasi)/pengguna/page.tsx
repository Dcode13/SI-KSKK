import type { Metadata, Route } from "next";
import Link from "next/link";
import { Building2, Settings2, ShieldOff, UserPlus, UsersRound } from "lucide-react";
import { BannerHalaman } from "@/components/kskk/banner-halaman";
import { LABEL_PERAN } from "@/core/auth/peran";
import { FormAkunBaru, halamanPengguna, KelolaAkun, type AkunTampil } from "@/modules/pengguna/ui";
import { Popup } from "@/modules/rencana-aksi/ui";

export const metadata: Metadata = { title: "Pengguna" };

const panel = "rounded-xl border border-garis bg-panel shadow-panel";

function LencanaAkun({ a }: { a: AkunTampil }) {
  const [warna, label] = !a.aktif
    ? ["bg-bahaya-1 text-bahaya", "Ditangguhkan"]
    : a.terkunci
      ? ["bg-[#fef3c7] text-waspada", "Terkunci sementara"]
      : a.belumGantiSandi
        ? ["bg-info-1 text-info", "Belum ganti sandi"]
        : ["bg-sukses-1 text-sukses", "Aktif"];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-bold ${warna}`}>{label}</span>;
}

function BarisAkun({ a, opdId }: { a: AkunTampil; opdId?: string }) {
  const peran = a.peran
    .filter((p) => !opdId || p.opdId === opdId)
    .map((p) => LABEL_PERAN[p.peran] + (p.dimensiNo ? ` ${p.dimensiNo}` : ""));
  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${a.aktif ? "" : "bg-[#fafbfc]"}`}>
      <span className="min-w-0 flex-1 basis-56">
        <b className={`block text-sm ${a.aktif ? "text-judul" : "text-redup"}`}>{a.nama}</b>
        <span className="text-[13px] text-redup">
          {peran.join(", ")} · <span className="font-mono">{a.username}</span>
          {a.email && <> · <span className="wrap-break-word font-mono">{a.email}</span></>}
        </span>
      </span>
      <span className="text-[13px] text-redup">{a.masukTerakhir ? `Masuk ${a.masukTerakhir}` : "Belum pernah masuk"}</span>
      <LencanaAkun a={a} />
      {a.bisaDikelola ? (
        <Link
          href={`/pengguna?akun=${a.id}` as Route}
          scroll={false}
          aria-label={`Kelola akun ${a.nama}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-garis-kuat px-3 text-[13px] font-semibold hover:bg-cekung"
        >
          <Settings2 className="size-4" aria-hidden="true" /> Kelola
        </Link>
      ) : (
        <span className="text-[12px] font-semibold text-redup">Akun Anda</span>
      )}
    </li>
  );
}

export default async function HalamanPengguna({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const data = await halamanPengguna();
  const { jumlah, perOpd, tim } = data;
  const dipilih = typeof sp.akun === "string" ? data.semua.find((a) => a.id === sp.akun && a.bisaDikelola) : undefined;
  const tambah = typeof sp.tambah === "string" ? sp.tambah : null;
  const ringkas = [
    { ikon: Building2, label: "OPD punya akun aktif", isi: `${jumlah.opdBerakun} dari ${jumlah.opd}` },
    { ikon: UsersRound, label: "Akun dinas aktif", isi: jumlah.aktif },
    { ikon: ShieldOff, label: "Akun ditangguhkan", isi: jumlah.ditangguhkan },
  ];

  return (
    <div className="space-y-5">
      <BannerHalaman judul="Pengguna" info={`${jumlah.opdBerakun} dari ${jumlah.opd} OPD punya akun`} />

      <section className={`${panel} flex flex-wrap items-center gap-x-10 gap-y-4 px-5 py-4`}>
        {ringkas.map((r) => (
          <div key={r.label} className="flex items-center gap-3">
            <span className="grid size-10 flex-none place-items-center rounded-full bg-[#e6edf5] text-navy-7"><r.ikon className="size-5" aria-hidden="true" /></span>
            <span><span className="block text-[13px] text-redup">{r.label}</span><b className="text-lg leading-tight text-judul">{r.isi}</b></span>
          </div>
        ))}
        <Link href={"/pengguna?tambah=baru" as Route} scroll={false} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-bold text-white hover:bg-[#254c70] md:ml-auto">
          <UserPlus className="size-5" aria-hidden="true" /> Tambah pengguna
        </Link>
      </section>

      <section className={`${panel} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 bg-cekung px-4 py-2.5">
          <h2 className="min-w-0 flex-1 text-lg font-extrabold text-judul">Akun Tim Pengendali dan Admin</h2>
          <Link href={"/pengguna?tambah=tim" as Route} scroll={false} className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-bold text-navy-7 hover:bg-panel">
            <UserPlus className="size-4" aria-hidden="true" /> Tambah akun Tim
          </Link>
        </div>
        <ul className="divide-y divide-garis border-t border-garis">{tim.map((a) => <BarisAkun key={a.id} a={a} />)}</ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-extrabold text-judul">Akun perangkat daerah</h2>
        <ul className="gap-3 min-[100rem]:columns-2">
          {perOpd.map((o) => (
            <li key={o.id} className={`${panel} mb-3 break-inside-avoid overflow-hidden`}>
              <div className="flex flex-wrap items-center gap-3 bg-cekung px-4 py-2.5">
                <h3 className="min-w-0 flex-1 text-[15px] font-bold text-judul">{o.nama}</h3>
                {o.akun.length === 0 && <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[12px] font-bold text-waspada">Belum ada akun</span>}
                <Link
                  href={`/pengguna?tambah=${o.id}` as Route}
                  scroll={false}
                  aria-label={`Tambah akun ${o.nama}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-bold text-navy-7 hover:bg-panel"
                >
                  <UserPlus className="size-4" aria-hidden="true" /> Tambah akun
                </Link>
              </div>
              {o.akun.length > 0 && <ul className="divide-y divide-garis border-t border-garis">{o.akun.map((a) => <BarisAkun key={a.id} a={a} opdId={o.id} />)}</ul>}
            </li>
          ))}
        </ul>
      </section>

      {tambah && (
        <Popup key={`tambah-${tambah}`} tutupHref={"/pengguna" as Route} judul="Tambah pengguna">
          <h2 className="mb-4 text-xl font-extrabold text-judul">Tambah pengguna</h2>
          <FormAkunBaru opd={perOpd.map(({ id, kode, nama }) => ({ id, kode, nama }))} dimensi={data.dimensi} opdAwal={perOpd.some((o) => o.id === tambah) ? tambah : ""} peranAwal={tambah === "tim" ? "sekretariat" : "operator"} />
        </Popup>
      )}
      {dipilih && (
        <Popup key={dipilih.id} tutupHref={"/pengguna" as Route} judul={`Kelola akun ${dipilih.nama}`}>
          <h2 className="text-xl font-extrabold text-judul">{dipilih.nama}</h2>
          <p className="mb-4 text-sm text-redup">
            {dipilih.peran.map((p) => [LABEL_PERAN[p.peran], p.dimensiNo, p.opdId && `· ${perOpd.find((o) => o.id === p.opdId)?.nama ?? "–"}`].filter(Boolean).join(" ")).join(", ")} · <span className="font-mono">{dipilih.username}</span>
            {dipilih.email && <> · <span className="wrap-break-word font-mono">{dipilih.email}</span></>}
          </p>
          <KelolaAkun akun={{ id: dipilih.id, nama: dipilih.nama, nip: dipilih.nip, email: dipilih.email, jabatan: dipilih.jabatan, aktif: dipilih.aktif }} />
        </Popup>
      )}
    </div>
  );
}

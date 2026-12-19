import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, Megaphone } from "lucide-react";
import { requireUser } from "@/core/auth/saat-ini";
import { formatTanggal, hariIniWita } from "@/core/lib/tanggal";
import { ringkasArahan } from "../arahan-data";
import { PERAN_ARAHAN } from "../arahan-service";

/** AR-03: pemberitahuan di menu kerja penerima selama ada arahan yang belum dilaporkan (Sekda: laporan yang belum ditutup). */
export async function BannerArahan() {
  const u = await requireUser();
  if (!(PERAN_ARAHAN as readonly string[]).includes(u.peranAktif)) return null;
  const r = await ringkasArahan(u);
  if (r.jumlah === 0) return null;
  const lewat = !r.ketua && r.terdekat !== null && r.terdekat < hariIniWita();
  return (
    <Link href={"/arahan" as Route} className={`flex items-center gap-3 rounded-xl border px-5 py-3.5 text-sm shadow-panel ${lewat ? "border-[#f3c2c2] bg-bahaya-1 hover:border-bahaya" : "border-[#f3d48b] bg-[#fffbeb] hover:border-[#d97706]"}`}>
      <Megaphone className={`size-5 flex-none ${lewat ? "text-bahaya" : "text-[#b45309]"}`} aria-hidden="true" />
      <span className="flex-1">
        {r.ketua
          ? <><b>{r.jumlah} laporan arahan</b> menunggu Anda periksa dan tutup.</>
          : <><b>{r.jumlah} arahan Sekda</b> perlu dikerjakan. {lewat ? <b className="text-bahaya">Ada yang lewat tenggat {formatTanggal(r.terdekat!)}.</b> : <>Tenggat terdekat <b>{formatTanggal(r.terdekat!)}</b>.</>}</>}
      </span>
      <span className="inline-flex items-center gap-1 font-bold text-navy-7">Buka <ArrowRight className="size-4" aria-hidden="true" /></span>
    </Link>
  );
}

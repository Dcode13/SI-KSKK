import { createElement, type ReactNode } from "react";
import {
  Baby, Building2, CalendarDays, ClipboardCheck, Coins, Crown, Fish, GraduationCap, HandHeart, HardHat, HeartPulse, IdCard, Landmark, Leaf, LineChart, Network,
  SearchCheck, Sprout, Stamp, Store, UserCog, UsersRound, Wheat, type LucideIcon,
} from "lucide-react";
import { uraianPeran, type KodePeran, type PenggunaSesi } from "@/core/auth/peran";
import { requireUser } from "@/core/auth/saat-ini";
import { dataPeriodeBerjalan } from "@/modules/master";

// Banner atas semua halaman (desain pengguna, 19 Des 2026): judul halaman, nama
// peran atau perangkat daerah yang sedang aktif, dan periode tahun kerja.

const IKON_OPD: [RegExp, LucideIcon][] = [
  [/ketahanan pangan/i, Wheat], [/pertanian/i, Sprout], [/kelautan|perikanan/i, Fish], [/kesehatan/i, HeartPulse],
  [/pendidikan/i, GraduationCap], [/lingkungan/i, Leaf], [/pekerjaan umum/i, HardHat], [/penanaman modal/i, Store],
  [/kependudukan/i, IdCard], [/sosial/i, HandHeart], [/kepegawaian/i, UsersRound], [/keuangan/i, Coins],
  [/perencanaan/i, LineChart], [/inspektorat/i, SearchCheck], [/perempuan|anak/i, Baby],
];
const IKON_PERAN: Record<KodePeran, LucideIcon> = {
  operator: Building2, kepala_opd: Building2, koordinator: Network, sekretariat: ClipboardCheck, sekretaris: Stamp, ketua: Crown, pengarah: Landmark, admin: UserCog,
};
const NAMA_TIM: Partial<Record<KodePeran, string>> = {
  sekretariat: "Sekretariat Tim Pengendali", sekretaris: "Sekretaris Tim Pengendali", ketua: "Ketua Tim Pengendali", pengarah: "Pengarah Tim Pengendali", admin: "Admin Aplikasi",
};

/** Nama dan ikon banner menurut peran aktif: peran OPD memakai nama perangkat daerahnya. */
function identitas(u: PenggunaSesi): { nama: string; ikon: LucideIcon } {
  const opd = u.peranAktif === "operator" || u.peranAktif === "kepala_opd" ? u.semuaPeran.find((c) => c.peran === u.peranAktif && c.opdNama)?.opdNama : null;
  if (opd) return { nama: opd, ikon: IKON_OPD.find(([pola]) => pola.test(opd))?.[1] ?? Building2 };
  return { nama: NAMA_TIM[u.peranAktif] ?? uraianPeran(u), ikon: IKON_PERAN[u.peranAktif] };
}

export async function BannerHalaman({
  judul,
  label,
  info,
  ikon,
  petak,
  children,
}: {
  judul: ReactNode;
  /** Pil kecil di atas judul, mis. "Dimensi 1". */
  label?: ReactNode;
  /** Baris kecil di bawah tahun kerja; bawaan: nama katalog Instrumen. */
  info?: ReactNode;
  /** Ikon pengganti ikon peran (mis. ikon dimensi), beserta gradasi petaknya. */
  ikon?: ReactNode;
  petak?: string;
  /** Keterangan halaman, tampil di bawah banner. */
  children?: ReactNode;
}) {
  // Halaman ganti sandi juga memakai banner ini; izin halaman tetap diperiksa halamannya sendiri.
  const [u, periode] = await Promise.all([requireUser({ bolehWajibGanti: true }), dataPeriodeBerjalan()]);
  const { nama, ikon: ikonPeran } = identitas(u);
  const panjang = typeof judul === "string" && judul.length > 38;
  return (
    <div className="space-y-3">
      <section className="relative overflow-hidden rounded-2xl border border-[#e8dfc4] bg-linear-to-r from-white via-[#fffaf0] to-[#fdf1c7] shadow-panel">
        <svg aria-hidden="true" viewBox="0 0 1200 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 w-full">
          <path d="M0 40 C 250 10, 450 70, 700 35 S 1050 0, 1200 30 L1200 60 L0 60 Z" fill="#f2b51f" />
          <path d="M0 50 C 300 25, 500 75, 760 45 S 1080 20, 1200 45 L1200 60 L0 60 Z" fill="#102c49" />
        </svg>
        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-3 px-4 pt-4 pb-9 sm:gap-y-4 sm:px-5 md:px-8">
          <span className={`hidden size-16 flex-none place-items-center rounded-full bg-linear-to-br shadow-inner sm:grid ${ikon ? `text-white ${petak ?? "from-[#3b82f6] to-[#1d4ed8]"}` : "from-[#fde68a] to-[#86efac] text-[#15803d]"}`}>
            {ikon ?? createElement(ikonPeran, { className: "size-9", "aria-hidden": true })}
          </span>
          <div className="min-w-0 flex-1 basis-72">
            {label && <p className="mb-1 text-[13px] font-bold text-navy-7">{label}</p>}
            <h1 className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-extrabold leading-tight tracking-tight text-judul ${panjang ? "text-[clamp(20px,2.4vw,28px)]" : "text-[clamp(24px,3vw,34px)]"}`}>{judul}</h1>
            <p className={`font-extrabold leading-tight text-judul ${panjang ? "mt-1 text-[clamp(16px,1.8vw,20px)]" : "text-[clamp(17px,2vw,24px)]"}`}>{nama}</p>
            {/* Di ponsel disembunyikan supaya banner tidak memakan layar. */}
            <p className="mt-1 hidden text-[13px] font-semibold italic text-[#3d4f63] sm:block">Kebijakan Strategis Kecepatan dan Ketepatan · Kabupaten Gorontalo Utara</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/85 px-3 py-2 shadow-md backdrop-blur sm:px-4 sm:py-2.5">
            <span className="grid size-10 flex-none place-items-center rounded-xl bg-linear-to-br from-[#3b82f6] to-[#1d4ed8] text-white sm:size-12">
              <CalendarDays className="size-6 sm:size-7" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[13px] font-semibold text-redup">Periode Tahun Kerja</span>
              <b className={`block font-extrabold leading-none text-judul ${periode ? "text-[24px] sm:text-[28px]" : "py-1 text-lg"}`}>{periode?.tahun ?? "Belum dimulai"}</b>
              {(info ?? periode?.katalog_nama) && <span className="mt-0.5 block text-[13px] text-[#3d4f63]">{info ?? periode?.katalog_nama}</span>}
            </span>
          </div>
        </div>
      </section>
      {children && <div className="max-w-5xl text-sm text-redup">{children}</div>}
    </div>
  );
}

import { createElement } from "react";
import {
  BadgeCheck, Calculator, ClipboardList, Database, FileSignature, FileText, GraduationCap, HandCoins, Landmark, ListChecks, Megaphone,
  MessagesSquare, Package, Scale, Search, ShieldAlert, ShoppingCart, Target, Truck, Users, type LucideIcon,
} from "lucide-react";

/** Ikon langkah dipilih dari kata kunci namanya, supaya kartu mudah dikenali sekilas. Urutan aturan penting. */
const ATURAN: [RegExp, LucideIcon][] = [
  [/risiko|spip|pengendalian intern|gratifikasi|integritas|pakta/i, ShieldAlert],
  [/pengaduan|skm|survei kepuasan|kepuasan/i, MessagesSquare],
  [/publikasi|sosialisasi|pengumuman|diseminasi/i, Megaphone],
  [/kontrak|nphd|penandatanganan|perjanjian kinerja/i, FileSignature],
  [/rka|anggaran|dpa|kua|ppas|ssh|belanja|kas\b|keuangan|kerugian|setor/i, Calculator],
  [/pengadaan|rup|penyedia|pemilihan|hps|pbj/i, ShoppingCart],
  [/serah terima|pho|fho|penyaluran|lokasi pekerjaan/i, Truck],
  [/aset|bmd|barang milik|inventarisasi|penghapusan/i, Package],
  [/data|statistik|dataset|survei/i, Database],
  [/tim|satgas|satuan tugas|pelaksana|petugas|pegawai|asn|jabatan|talenta/i, Users],
  [/kompetensi|pelatihan|pengembangan/i, GraduationCap],
  [/sop|standar|prosedur|kebijakan/i, ListChecks],
  [/verifikasi|validasi|rekonsiliasi|reviu|audit|pemeriksaan|evaluasi|monitoring|monev|pemantauan/i, Search],
  [/laporan|pelaporan|lakip|lkjip|lkpd|lpj/i, FileText],
  [/target|indikator|kinerja|sasaran/i, Target],
  [/sanksi|reward|disiplin|biaya/i, Scale],
  [/pad|pendapatan|retribusi|pajak/i, HandCoins],
  [/renja|renstra|rpjmd|rkpd|rencana|perencanaan|rancangan/i, ClipboardList],
  [/penetapan|sk\b|pengesahan/i, BadgeCheck],
  [/daerah|kabupaten/i, Landmark],
];

export function ikonLangkah(nama: string): LucideIcon {
  return ATURAN.find(([p]) => p.test(nama))?.[1] ?? FileText;
}

/** Ikon langkah sebagai komponen tetap (ikon dipilih dari nama langkah). */
export function IkonLangkah({ nama, className }: { nama: string; className?: string }) {
  return createElement(ikonLangkah(nama), { className, "aria-hidden": true });
}

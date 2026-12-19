import { MemuatKskk } from "@/components/kskk/memuat-kskk";

// Tampil di area isi (sidebar dan header tetap) selama halaman tujuan disiapkan server.
export default function MemuatHalaman() {
  return <MemuatKskk pesan="Memuat halaman…" />;
}

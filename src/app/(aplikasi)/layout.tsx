import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/core/auth/saat-ini";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  // Halaman di dalamnya tetap wajib memanggil requireUser/requireRole sendiri;
  // layout tidak dijalankan ulang di setiap navigasi.
  const pengguna = await requireUser({ bolehWajibGanti: true });
  return <AppShell pengguna={pengguna}>{children}</AppShell>;
}

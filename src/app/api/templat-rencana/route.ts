import { cakupanAktif } from "@/core/auth/peran";
import { requireRole } from "@/core/auth/saat-ini";
import { hariIniWita } from "@/core/lib/tanggal";
import { buatTemplatOpd } from "@/modules/rencana-opd/ui";

/** Unduh templat Excel rencana aksi OPD peran aktif (keputusan 0003). */
export async function GET() {
  const u = await requireRole(["operator", "kepala_opd"]);
  const opdId = cakupanAktif(u).opdIds[0];
  const opdNama = u.semuaPeran.find((c) => c.peran === u.peranAktif && c.opdId === opdId)?.opdNama ?? "OPD";
  const hasil = opdId ? await buatTemplatOpd(opdId, opdNama, hariIniWita()) : null;
  if (!hasil) return new Response("Belum ada periode yang berjalan.", { status: 409, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(new Uint8Array(hasil.isi), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(hasil.nama)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

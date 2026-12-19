import { angkaMenu } from "@/components/layout/angka-menu";
import { penggunaSaatIni } from "@/core/auth/saat-ini";

/** Angka merah di menu; diambil ulang saat pengguna berpindah halaman. */
export async function GET() {
  const u = await penggunaSaatIni();
  if (!u) return Response.json({}, { status: 401 });
  return Response.json(await angkaMenu(u), { headers: { "Cache-Control": "private, no-store" } });
}

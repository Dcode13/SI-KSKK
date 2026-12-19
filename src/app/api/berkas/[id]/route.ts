import { notFound } from "next/navigation";
import { requireUser } from "@/core/auth/saat-ini";
import { bacaBerkas } from "@/core/berkas";
import { lampiranArahan, lampiranRekomendasi } from "@/modules/kendali";
import { berkasUntukDiunduh } from "@/modules/penilaian";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Hanya jenis ini yang ditampilkan langsung di peramban; lainnya diunduh. */
const BOLEH_INLINE = new Set(["application/pdf", "image/png", "image/jpeg"]);

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const b = (await berkasUntukDiunduh(u, id)) ?? (await lampiranRekomendasi(u, id)) ?? (await lampiranArahan(u, id));
  if (!b) notFound();
  const isi = await bacaBerkas(b.lokasi);
  const cara = BOLEH_INLINE.has(b.tipe) ? "inline" : "attachment";
  return new Response(new Uint8Array(isi), {
    headers: {
      "Content-Type": b.tipe,
      "Content-Length": String(isi.byteLength),
      "Content-Disposition": `${cara}; filename*=UTF-8''${encodeURIComponent(b.nama_asli)}`,
      "Cache-Control": "private, no-store",
      // Jenis berkas sudah dibatasi lewat isinya (PDF, PNG, JPG, Word, Excel; HTML/SVG ditolak),
      // jadi peramban tidak akan menjalankan skrip dari berkas di asal aplikasi.
      "X-Content-Type-Options": "nosniff",
    },
  });
}

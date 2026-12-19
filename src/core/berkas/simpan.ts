import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { env } from "@/core/config/env";
import type { JenisBerkas } from "./jenis";

// Komentar turbopackIgnore: jalur berkas ditentukan saat jalan (FILE_STORAGE_DIR), jadi build
// tidak boleh melacaknya; tanpa ini seluruh proyek (termasuk storage/ berisi bukti OPD) ikut
// terbawa ke paket standalone.

/** Folder akar penyimpanan berkas (FILE_STORAGE_DIR atau ./storage). */
export function folderBerkas(): string {
  return resolve(/*turbopackIgnore: true*/ env().FILE_STORAGE_DIR ?? join(/*turbopackIgnore: true*/ process.cwd(), "storage"));
}

/** Jalur mutlak untuk lokasi relatif, dijamin tetap di dalam folder akar. */
function jalurAman(lokasi: string): string {
  const akar = folderBerkas();
  const jalur = resolve(akar, lokasi);
  if (!jalur.startsWith(akar + sep)) throw new Error("Lokasi berkas tidak sah.");
  return jalur;
}

/**
 * Menulis isi berkas ke disk dengan nama acak: berkas/YYYY/MM/<uuid>.<ext>.
 * Nama asli dari pengguna tidak pernah dipakai sebagai jalur.
 */
export async function tulisBerkas(isi: Uint8Array, jenis: JenisBerkas): Promise<{ lokasi: string; sha256: string }> {
  const kini = new Date();
  const lokasi = `berkas/${kini.getUTCFullYear()}/${String(kini.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${jenis.ekstensi}`;
  const jalur = jalurAman(lokasi);
  await mkdir(/*turbopackIgnore: true*/ dirname(jalur), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ jalur, isi, { flag: "wx" });
  return { lokasi, sha256: createHash("sha256").update(isi).digest("hex") };
}

export async function bacaBerkas(lokasi: string): Promise<Buffer> {
  return readFile(/*turbopackIgnore: true*/ jalurAman(lokasi));
}

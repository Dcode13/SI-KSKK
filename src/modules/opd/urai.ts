// Mengurai daftar OPD tempelan dan menyusun kode. Murni: dipakai service, formulir, dan tes.

/** Kode OPD untuk usulan username: huruf kecil, angka, dan strip, 2–30 karakter. */
export function usulanKode(teks: string): string {
  return teks
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/, "");
}

export interface BarisOpd { nama: string; singkatan: string | null; kode: string }
export const MAKS_BARIS = 200;

/**
 * Satu OPD per baris: "Nama" atau "Nama ; Singkatan" (juga | atau tab, sehingga dua kolom Excel bisa
 * langsung ditempel). Nomor urut di awal baris dibuang. Kode yang kembar diberi angka.
 */
export function uraiDaftar(teks: string, kodeTerpakai: ReadonlySet<string> = new Set()): { baris: BarisOpd[]; galat: string[] } {
  const baris: BarisOpd[] = [];
  const galat: string[] = [];
  const kode = new Set(kodeTerpakai);
  const nama = new Set<string>();
  const isi = teks.split(/\r?\n/).map((b, i) => ({ no: i + 1, b: b.trim() })).filter((x) => x.b);
  if (isi.length > MAKS_BARIS) return { baris, galat: [`Maksimal ${MAKS_BARIS} baris sekali tambah.`] };
  for (const { no, b } of isi) {
    let kolom = b.split(/\s*[;|\t]\s*/).map((k) => k.trim().replace(/\s+/g, " ")).filter(Boolean);
    if (kolom.length > 1 && /^\d+[.)]?$/.test(kolom[0]!)) kolom = kolom.slice(1);
    const n = (kolom[0] ?? "").replace(/^\d+[.)]\s*/, "");
    const s = kolom[1] ?? null;
    if (kolom.length > 2) { galat.push(`Baris ${no}: terlalu banyak kolom. Tulis "Nama ; Singkatan".`); continue; }
    if (n.length < 5 || n.length > 150) { galat.push(`Baris ${no}: nama OPD harus 5–150 karakter.`); continue; }
    if (s && s.length > 40) { galat.push(`Baris ${no}: singkatan maksimal 40 karakter.`); continue; }
    if (nama.has(n.toLowerCase())) { galat.push(`Baris ${no}: "${n}" tertulis dua kali.`); continue; }
    nama.add(n.toLowerCase());
    const dasar = usulanKode(s ?? n);
    if (dasar.length < 2) { galat.push(`Baris ${no}: kode tidak bisa dibuat dari "${s ?? n}".`); continue; }
    let k = dasar;
    for (let i = 2; kode.has(k); i++) k = `${dasar.slice(0, 26)}-${i}`;
    kode.add(k);
    baris.push({ nama: n, singkatan: s, kode: k });
  }
  if (!isi.length) galat.push("Tulis minimal satu OPD.");
  return { baris, galat };
}

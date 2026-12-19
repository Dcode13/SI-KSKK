// Memecah teks "Sumber Bukti" menjadi butir bukti (slot unggah).
// Urutan pemisah: butir "•"/baris baru, lalu ";", lalu ",". Tanda "&" tidak dipecah
// karena sering bagian dari satu nama dokumen ("Penghargaan & Sanksi").
export function pecahBukti(teks: string | null | undefined): string[] {
  const s = (teks ?? "").trim();
  if (!s) return [];
  const bersih = (xs: string[]) => xs.map((x) => x.replace(/^[•\-–\s]+/, "").replace(/[.;,\s]+$/, "").trim()).filter(Boolean);
  if (/[•\n]/.test(s)) return bersih(s.split(/\n|•/));
  if (s.includes(";")) return bersih(s.split(";"));
  if (s.includes(",")) return bersih(s.split(","));
  return bersih([s]);
}

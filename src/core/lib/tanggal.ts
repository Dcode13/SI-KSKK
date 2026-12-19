// Tanggal dalam zona waktu Gorontalo (WITA, UTC+8), format YYYY-MM-DD.
const FORMAT_WITA = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar", year: "numeric", month: "2-digit", day: "2-digit" });

export function hariIniWita(sekarang: Date = new Date()): string {
  return FORMAT_WITA.format(sekarang);
}

/** Selisih hari kalender b − a untuk dua tanggal YYYY-MM-DD. */
export function selisihHari(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2027-02-15" → "15 Feb 2027". */
export function formatTanggal(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${BULAN[m! - 1]} ${y}`;
}

/** Tambah n hari (kalender) atau n hari kerja (Senin–Jumat; hari libur nasional belum dihitung). */
export function tambahHari(iso: string, n: number, satuan: "hari" | "hari_kerja"): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (satuan === "hari") {
    d.setUTCDate(d.getUTCDate() + n);
  } else {
    let sisa = n;
    while (sisa > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      const hari = d.getUTCDay();
      if (hari !== 0 && hari !== 6) sisa--;
    }
  }
  return d.toISOString().slice(0, 10);
}

/** Tambah n bulan; tanggal disesuaikan ke akhir bulan bila tidak ada (31 Jan + 1 bulan = 28/29 Feb). */
export function tambahBulan(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const akhir = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, akhir))).toISOString().slice(0, 10);
}

// Jalur kurva halus untuk grafik garis. Memakai interpolasi monoton (Fritsch–Carlson): kurva tidak
// pernah melewati nilai titiknya, jadi garis tidak tampak menembus 100 atau turun di bawah 0.

export interface Titik { x: number; y: number }

export function jalurMonoton(t: readonly Titik[]): string {
  if (t.length === 0) return "";
  const b = (n: number) => Math.round(n * 100) / 100;
  let d = `M${b(t[0]!.x)},${b(t[0]!.y)}`;
  if (t.length === 1) return d;
  const n = t.length;
  const m = Array.from({ length: n - 1 }, (_, i) => (t[i + 1]!.y - t[i]!.y) / (t[i + 1]!.x - t[i]!.x));
  const g = t.map((_, i) => (i === 0 ? m[0]! : i === n - 1 ? m[n - 2]! : m[i - 1]! * m[i]! <= 0 ? 0 : (m[i - 1]! + m[i]!) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { g[i] = 0; g[i + 1] = 0; continue; }
    const a = g[i]! / m[i]!, c = g[i + 1]! / m[i]!, s = a * a + c * c;
    if (s > 9) { const k = 3 / Math.sqrt(s); g[i] = k * a * m[i]!; g[i + 1] = k * c * m[i]!; }
  }
  for (let i = 0; i < n - 1; i++) {
    const p = t[i]!, q = t[i + 1]!, h = (q.x - p.x) / 3;
    d += `C${b(p.x + h)},${b(p.y + g[i]! * h)} ${b(q.x - h)},${b(q.y - g[i + 1]! * h)} ${b(q.x)},${b(q.y)}`;
  }
  return d;
}

/** Memecah deret menjadi ruas yang berurutan; nilai kosong memutus garis (tidak ditebak). */
export function ruasTerisi<T extends { nilai: number | null }>(deret: readonly T[]): { i: number; nilai: number }[][] {
  const hasil: { i: number; nilai: number }[][] = [];
  let ruas: { i: number; nilai: number }[] = [];
  deret.forEach((x, i) => {
    if (x.nilai === null) { if (ruas.length) hasil.push(ruas); ruas = []; } else ruas.push({ i, nilai: x.nilai });
  });
  if (ruas.length) hasil.push(ruas);
  return hasil;
}

// Mengubah variabel lingkungan sementara di tes; kembalikan dengan fungsi yang dikembalikan.
// NODE_ENV bertipe hanya-baca di tipe Next.js, jadi ditulis lewat Reflect.
export function aturEnv(nilai: Record<string, string | undefined>): () => void {
  const lama = Object.fromEntries(Object.keys(nilai).map((k) => [k, process.env[k]]));
  const tulis = (x: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(x)) {
      if (v === undefined) Reflect.deleteProperty(process.env, k);
      else Reflect.set(process.env, k, v);
    }
  };
  tulis(nilai);
  return () => tulis(lama);
}

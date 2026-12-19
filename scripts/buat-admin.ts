// Membuat akun admin pertama di server (keputusan 0006).
// Jalankan: npm run admin:buat -- <username> "<nama lengkap>"
import { db } from "../src/core/db";
import { buatAdminPertama } from "../src/modules/pengguna/service";

async function utama() {
  const [username, nama] = process.argv.slice(2);
  if (!username || !nama) throw new Error('Pemakaian: npm run admin:buat -- <username> "<nama lengkap>"');
  const r = await buatAdminPertama({ username, nama });
  if (!r.ok) throw new Error(r.pesan);
  console.log(`Admin dibuat.\n  Username             : ${r.username}\n  Kata sandi sementara : ${r.sandi}\nKata sandi ini tidak ditampilkan lagi dan wajib diganti saat pertama masuk.`);
}

utama()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db().destroy());

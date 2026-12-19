// Mengisi data pengembangan: OPD contoh dan akun uji per peran.
// Jalankan: npm run db:seed   (butuh DATABASE_URL dan DEV_SANDI_UJI di .env.local)
// Aman dijalankan berulang (upsert). Menolak berjalan di produksi.
import { OPD_DEV } from "../database/seeds/dev/opd";
import { hashSandi } from "../src/core/auth/sandi";
import { buatDb, type Db } from "../src/core/db/client";
import { AKUN_UJI } from "../src/modules/autentikasi/akun-uji";

export async function isiDataDev(d: Db, sandiUji: string, log: (s: string) => void = console.log) {
  if (sandiUji.length < 10) throw new Error("DEV_SANDI_UJI minimal 10 karakter.");
  const hash = await hashSandi(sandiUji);

  await d.transaction().execute(async (tx) => {
    for (const o of OPD_DEV) {
      await tx
        .insertInto("opd")
        .values(o)
        .onConflict((oc) => oc.column("kode").doUpdateSet({ nama: o.nama, singkatan: o.singkatan }))
        .execute();
    }
    const opd = new Map((await tx.selectFrom("opd").select(["id", "kode"]).execute()).map((r) => [r.kode, r.id]));

    for (const a of AKUN_UJI) {
      const p = await tx
        .insertInto("pengguna")
        .values({ username: a.username, nip: a.nip ?? null, nama: a.nama, jabatan: a.jabatan, hash_sandi: hash, wajib_ganti_sandi: false })
        .onConflict((oc) =>
          oc.column("username").doUpdateSet({ nama: a.nama, jabatan: a.jabatan, hash_sandi: hash, aktif: true, gagal_masuk: 0, terkunci_sampai: null }),
        )
        .returning("id")
        .executeTakeFirstOrThrow();

      await tx.deleteFrom("peran_pengguna").where("pengguna_id", "=", p.id).execute();
      for (const r of a.peran) {
        const opdId = r.opdKode ? opd.get(r.opdKode) : null;
        if (r.opdKode && !opdId) throw new Error(`OPD ${r.opdKode} tidak ditemukan`);
        await tx
          .insertInto("peran_pengguna")
          .values({ pengguna_id: p.id, peran: r.peran, opd_id: opdId ?? null, dimensi_no: r.dimensi ?? null })
          .execute();
      }
    }
  });
  log(`OPD: ${OPD_DEV.length}, akun uji: ${AKUN_UJI.length} (${AKUN_UJI.map((a) => a.username).join(", ")})`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/seed.ts")) {
  if (process.env.NODE_ENV === "production") {
    console.error("Seed data uji tidak boleh dijalankan di produksi.");
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  const sandi = process.env.DEV_SANDI_UJI;
  if (!url || !sandi) {
    console.error("Isi DATABASE_URL dan DEV_SANDI_UJI di .env.local");
    process.exit(1);
  }
  const d = buatDb(url, 1);
  isiDataDev(d, sandi)
    .catch((e: unknown) => {
      console.error(e instanceof Error ? e.message : e);
      process.exitCode = 1;
    })
    .finally(() => d.destroy());
}

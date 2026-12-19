// Database uji untuk tes integrasi. Memakai TEST_DATABASE_URL yang namanya
// WAJIB berakhiran _test; skema public dikosongkan lalu dimigrasi ulang,
// jadi database pengembangan tidak pernah tersentuh.
import pg from "pg";
import { jalankanMigrasi } from "../../scripts/migrate";
import { isiDataDev } from "../../scripts/seed";
import { buatDb, pakaiDbUntukTes, type Db } from "../../src/core/db/client";

export const SANDI_UJI = "sandi-uji-12345";

export function urlDbUji(): string | null {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return null;
  const nama = new URL(url).pathname.replace(/^\//, "");
  if (!nama.endsWith("_test")) throw new Error(`TEST_DATABASE_URL harus menunjuk database berakhiran _test (sekarang: ${nama}).`);
  return url;
}

/** Alasan melewati tes bila database uji belum diatur (untuk opsi `skip` node:test). */
export const lewatiTanpaDb = urlDbUji() ? false : "TEST_DATABASE_URL belum diatur";

export async function siapkanDbUji(): Promise<Db> {
  const url = urlDbUji();
  if (!url) throw new Error("TEST_DATABASE_URL belum diatur");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  await c.end();
  await jalankanMigrasi(url, () => {});
  const d = buatDb(url, 4);
  await isiDataDev(d, SANDI_UJI, () => {});
  pakaiDbUntukTes(d);
  return d;
}

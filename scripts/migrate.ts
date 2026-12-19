// Menerapkan berkas database/migrations/*.sql secara berurutan.
// Jalankan: npm run db:migrate   (DATABASE_URL dari .env.local)
//
// Beda dengan digides: setiap berkas dicatat beserta checksum SHA-256-nya.
// Bila isi berkas yang sudah diterapkan berubah, skrip berhenti, karena
// migrasi yang sudah berjalan di server tidak boleh disunting.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

export async function jalankanMigrasi(connectionString: string, log: (s: string) => void = console.log) {
  const dir = join(process.cwd(), "database", "migrations");
  const pool = new pg.Pool({ connectionString, max: 1 });
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   text PRIMARY KEY,
        checksum   text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )`);

    const files = readdirSync(dir).filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f)).sort();
    const { rows } = await pool.query<{ filename: string; checksum: string }>(
      "SELECT filename, checksum FROM schema_migrations",
    );
    const sudah = new Map(rows.map((r) => [r.filename, r.checksum]));

    for (const file of files) {
      const sql = readFileSync(join(dir, file), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      const lama = sudah.get(file);
      if (lama) {
        if (lama !== checksum) {
          throw new Error(`Berkas ${file} sudah diterapkan tetapi isinya berubah. Buat berkas migrasi baru, jangan menyunting yang lama.`);
        }
        log(`lewati   ${file}`);
        continue;
      }
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)", [file, checksum]);
        await client.query("COMMIT");
        log(`terapkan ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        log(`GAGAL    ${file}`);
        throw error;
      } finally {
        client.release();
      }
    }
  } finally {
    await pool.end();
  }
}

// Dijalankan langsung (bukan diimpor tes).
if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/migrate.ts")) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL belum diatur di .env.local");
    process.exit(1);
  }
  jalankanMigrasi(url).catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}

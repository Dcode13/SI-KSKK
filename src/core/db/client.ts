import "server-only";
import { Kysely, PostgresDialect, type Transaction } from "kysely";
import pg from "pg";
import { env } from "@/core/config/env";
import type { Database } from "./types";

// Kolom `date` dikembalikan apa adanya ("YYYY-MM-DD"), bukan Date. Bawaan pg mengubahnya
// menjadi Date tengah malam zona lokal server, yang bisa bergeser satu hari.
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);

export type Db = Kysely<Database>;
export type Tx = Transaction<Database>;
/** Fungsi repository menerima koneksi biasa atau transaksi yang sedang berjalan. */
export type DbAtauTx = Db | Tx;

export function buatDb(connectionString: string, max = 10): Db {
  return new Kysely<Database>({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString, max }) }),
  });
}

// Satu pool per proses. Disimpan di globalThis supaya hot reload `next dev`
// tidak membuat pool baru setiap kali berkas berubah.
const g = globalThis as unknown as { __siKskkDb?: Db };

export function db(): Db {
  g.__siKskkDb ??= buatDb(env().DATABASE_URL);
  return g.__siKskkDb;
}

/** Hanya untuk tes: arahkan db() ke database uji. */
export function pakaiDbUntukTes(instance: Db) {
  g.__siKskkDb = instance;
}

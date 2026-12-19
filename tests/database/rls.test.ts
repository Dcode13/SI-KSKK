// Supabase membuka skema public lewat API otomatis. Setiap tabel wajib memakai RLS
// (migrasi 0018); tes ini gagal bila migrasi baru lupa menyalakannya.
import assert from "node:assert/strict";
import { test } from "node:test";
import { sql } from "kysely";
import { lewatiTanpaDb, siapkanDbUji } from "../helpers/db";

test("semua tabel di skema public memakai row level security", { skip: lewatiTanpaDb }, async () => {
  const d = await siapkanDbUji();
  try {
    const { rows } = await sql<{ nama: string; rls: boolean }>`
      SELECT relname AS nama, relrowsecurity AS rls FROM pg_class
      WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')`.execute(d);
    assert.ok(rows.length > 20);
    assert.deepEqual(rows.filter((r) => !r.rls).map((r) => r.nama), []);
  } finally {
    await d.destroy();
  }
});

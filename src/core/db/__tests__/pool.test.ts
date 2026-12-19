import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { keModeTransaksi, opsiPool } from "../pool";

const SESI = "postgresql://postgres.ref:s%40ndi@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require";
const TRANSAKSI = "postgresql://postgres.ref:s%40ndi@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require";
const LOKAL = "postgresql://kskk:rahasia@localhost:5432/si_kskk";

describe("opsi pool database", () => {
  test("Session pooler Supabase diganti ke Transaction pooler, yang lain dibiarkan", () => {
    assert.equal(keModeTransaksi(SESI), TRANSAKSI);
    assert.equal(keModeTransaksi(TRANSAKSI), TRANSAKSI);
    assert.equal(keModeTransaksi(LOKAL), LOKAL);
    assert.equal(keModeTransaksi("postgresql://u:p@db.ref.supabase.co:5432/postgres"), "postgresql://u:p@db.ref.supabase.co:5432/postgres");
    assert.equal(keModeTransaksi("bukan url"), "bukan url");
  });

  test("di Vercel: mode Transaction dan pool kecil", () => {
    const o = opsiPool(SESI, undefined, { VERCEL: "1" });
    assert.equal(o.connectionString, TRANSAKSI);
    assert.equal(o.max, 5);
    assert.equal(o.idleTimeoutMillis, 5_000);
    assert.equal(o.connectionTimeoutMillis, 10_000);
  });

  test("di server biasa: alamat apa adanya, DB_POOL_MAX dan max eksplisit dihormati", () => {
    const o = opsiPool(SESI, undefined, {});
    assert.equal(o.connectionString, SESI);
    assert.equal(o.max, 10);
    assert.equal(opsiPool(LOKAL, undefined, { DB_POOL_MAX: "3" }).max, 3);
    assert.equal(opsiPool(LOKAL, 1, { DB_POOL_MAX: "3", VERCEL: "1" }).max, 1);
  });
});

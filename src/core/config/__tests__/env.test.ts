import assert from "node:assert/strict";
import { test } from "node:test";
import { aturEnv } from "../../../../tests/helpers/env";
import { masukCepatAktif } from "../env";

test("masuk cepat: selalu aktif di luar produksi", () => {
  for (const mode of ["development", "test", undefined]) {
    const pulihkan = aturEnv({ NODE_ENV: mode, MASUK_CEPAT: undefined });
    try {
      assert.equal(masukCepatAktif(), true, String(mode));
    } finally {
      pulihkan();
    }
  }
});

test("masuk cepat: di produksi mati, kecuali MASUK_CEPAT=aktif persis", () => {
  for (const nilai of [undefined, "", "1", "true", "ya", "AKTIF", " aktif"]) {
    const pulihkan = aturEnv({ NODE_ENV: "production", MASUK_CEPAT: nilai });
    try {
      assert.equal(masukCepatAktif(), false, JSON.stringify(nilai));
    } finally {
      pulihkan();
    }
  }
  const pulihkan = aturEnv({ NODE_ENV: "production", MASUK_CEPAT: "aktif" });
  try {
    assert.equal(masukCepatAktif(), true);
  } finally {
    pulihkan();
  }
});

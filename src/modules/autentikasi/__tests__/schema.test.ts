import assert from "node:assert/strict";
import { test } from "node:test";
import { galatPerKolom, skemaGantiSandi, skemaMasuk } from "../schema";

test("skema masuk memangkas spasi dan menolak isian kosong", () => {
  assert.deepEqual(skemaMasuk.parse({ pengenal: "  sekretariat ", sandi: "x" }), { pengenal: "sekretariat", sandi: "x" });
  const r = skemaMasuk.safeParse({ pengenal: " ", sandi: "" });
  assert.ok(!r.success);
  assert.deepEqual(Object.keys(galatPerKolom(r.error)).sort(), ["pengenal", "sandi"]);
});

test("skema ganti sandi: minimal 10, konfirmasi sama, harus berbeda dari lama", () => {
  const ok = skemaGantiSandi.safeParse({ sandiLama: "lama-sekali-1", sandiBaru: "baru-sekali-1", konfirmasi: "baru-sekali-1" });
  assert.ok(ok.success);
  const pendek = skemaGantiSandi.safeParse({ sandiLama: "a", sandiBaru: "pendek", konfirmasi: "pendek" });
  assert.ok(!pendek.success && galatPerKolom(pendek.error).sandiBaru);
  const beda = skemaGantiSandi.safeParse({ sandiLama: "a", sandiBaru: "baru-sekali-1", konfirmasi: "baru-sekali-2" });
  assert.ok(!beda.success && galatPerKolom(beda.error).konfirmasi);
  const sama = skemaGantiSandi.safeParse({ sandiLama: "sama-sekali-1", sandiBaru: "sama-sekali-1", konfirmasi: "sama-sekali-1" });
  assert.ok(!sama.success && galatPerKolom(sama.error).sandiBaru);
});

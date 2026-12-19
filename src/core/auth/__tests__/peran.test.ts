import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cakupanAktif, peranAwal, peranUnik, punyaPeran, uraianPeran, type CakupanPeran } from "../peran";
import { bentukTokenSah, buatToken, hashToken } from "../token";
import { cocokSandi, hashSandi } from "../sandi";

const bappeda: CakupanPeran[] = [
  { peran: "koordinator", opdId: null, opdNama: null, dimensiNo: 9 },
  { peran: "koordinator", opdId: null, opdNama: null, dimensiNo: 1 },
  { peran: "kepala_opd", opdId: "opd-bappeda", opdNama: "Bappeda", dimensiNo: null },
];

describe("peran dan cakupan", () => {
  test("peran unik berurutan dan peran awal", () => {
    assert.deepEqual(peranUnik(bappeda), ["koordinator", "kepala_opd"]);
    assert.equal(peranAwal(bappeda), "koordinator");
    assert.equal(peranAwal([]), null);
  });

  test("punyaPeran memeriksa cakupan dimensi dan OPD", () => {
    assert.ok(punyaPeran(bappeda, "koordinator", { dimensi: 1 }));
    assert.ok(punyaPeran(bappeda, "koordinator", { dimensi: 9 }));
    assert.ok(!punyaPeran(bappeda, "koordinator", { dimensi: 3 }));
    assert.ok(punyaPeran(bappeda, "kepala_opd", { opdId: "opd-bappeda" }));
    assert.ok(!punyaPeran(bappeda, "kepala_opd", { opdId: "opd-lain" }));
    assert.ok(!punyaPeran(bappeda, "operator"));
  });

  test("cakupan aktif dan uraian mengikuti peran aktif", () => {
    const u = { peranAktif: "koordinator" as const, semuaPeran: bappeda };
    assert.deepEqual(cakupanAktif(u), { opdIds: [], dimensi: [1, 9] });
    assert.equal(uraianPeran(u), "Koordinator Dimensi 1 & 9");
    assert.equal(uraianPeran({ ...u, peranAktif: "kepala_opd" }), "Kepala OPD · Bappeda");
  });
});

describe("token dan kata sandi", () => {
  test("token acak 43 karakter, hash 32 byte, tidak sama dengan token", () => {
    const t = buatToken();
    assert.ok(bentukTokenSah(t));
    assert.notEqual(buatToken(), t);
    assert.equal(hashToken(t).length, 32);
    assert.ok(!bentukTokenSah("pendek"));
    assert.ok(!bentukTokenSah(t + "'"));
  });

  test("Argon2id cocok untuk sandi benar, tidak untuk sandi salah atau hash rusak", async () => {
    const h = await hashSandi("rahasia-sekali-123");
    assert.match(h, /^\$argon2id\$/);
    assert.equal(await cocokSandi(h, "rahasia-sekali-123"), true);
    assert.equal(await cocokSandi(h, "salah"), false);
    assert.equal(await cocokSandi("bukan-hash", "apa saja"), false);
  });
});

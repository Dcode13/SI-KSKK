import assert from "node:assert/strict";
import { test } from "node:test";
import { berlakuBagiOpd, bolehAturPelaksana } from "../pelaksana";

test("berlakuBagiOpd: semua OPD dan belum ditentukan tampil, kabupaten tidak, OPD tertentu hanya bila cocok", () => {
  assert.equal(berlakuBagiOpd("semua_opd", [], ["dkp"]), true);
  assert.equal(berlakuBagiOpd("belum_ditentukan", [], ["dkp"]), true);
  assert.equal(berlakuBagiOpd("kabupaten", [], ["dkp"]), false);
  assert.equal(berlakuBagiOpd("opd_tertentu", ["bappeda", "bkeu"], ["dkp"]), false);
  assert.equal(berlakuBagiOpd("opd_tertentu", ["bappeda", "dkp"], ["dkp"]), true);
  assert.equal(berlakuBagiOpd("opd_tertentu", ["bappeda"], []), false);
});


test("bolehAturPelaksana: arsip hanya boleh bila masih dipakai periode aktif", () => {
  assert.equal(bolehAturPelaksana("draf", false), true);
  assert.equal(bolehAturPelaksana("berlaku", false), true);
  assert.equal(bolehAturPelaksana("arsip", false), false);
  assert.equal(bolehAturPelaksana("arsip", true), true);
});

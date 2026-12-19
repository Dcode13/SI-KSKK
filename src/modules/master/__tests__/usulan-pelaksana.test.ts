import assert from "node:assert/strict";
import { test } from "node:test";
import { cariOpdUsulan, JUMLAH_USULAN, usulanPelaksana } from "../usulan-pelaksana";

test("usulan pelaksana dari Pedoman: 173 langkah, dicocokkan per dimensi + nama (spasi/huruf besar diabaikan)", () => {
  assert.equal(JUMLAH_USULAN, 173);
  assert.deepEqual(usulanPelaksana(1, "Pembentukan Tim Penyusun RPJMD"), {
    pelaksana: "opd_tertentu", opd: ["bappeda"], dasar: "Pedoman hal. 8, penanggung jawab: Bupati / Bappeda",
  });
  assert.equal(usulanPelaksana(1, "  penetapan RPJMD   menjadi perda ")?.pelaksana, "kabupaten");
  assert.equal(usulanPelaksana(1, "Pembentukan Tim Penyusun Renja PD")?.pelaksana, "semua_opd");
  assert.match(usulanPelaksana(8, "Menetapkan Satuan Tugas (Satgas) SPIP OPD dan peran penanggung jawab")?.dasar ?? "", /Instrumen/);
  assert.equal(usulanPelaksana(2, "Pembentukan Tim Penyusun RPJMD"), null);
  assert.equal(usulanPelaksana(1, "Langkah yang tidak ada"), null);
});

test("cariOpdUsulan mencocokkan nama atau singkatan OPD", () => {
  const opd = [
    { id: "a", nama: "Badan Perencanaan Pembangunan Daerah", singkatan: "Bappeda" },
    { id: "b", nama: "Badan Keuangan", singkatan: null },
    { id: "c", nama: "Inspektorat Daerah", singkatan: "Inspektorat" },
    { id: "d", nama: "Dinas Ketahanan Pangan", singkatan: "DKP" },
  ];
  assert.deepEqual(cariOpdUsulan("bappeda", opd), ["a"]);
  assert.deepEqual(cariOpdUsulan("keuangan", opd), ["b"]);
  assert.deepEqual(cariOpdUsulan("inspektorat", opd), ["c"]);
  assert.deepEqual(cariOpdUsulan("keuangan", [opd[3]!]), []);
});

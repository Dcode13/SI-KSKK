import assert from "node:assert/strict";
import { test } from "node:test";
import { pecahBukti } from "../bukti";

test("pecahBukti: butir, titik koma, koma; & dan garis miring tidak dipecah", () => {
  assert.deepEqual(pecahBukti("SK Tim Penyusun RPJMD"), ["SK Tim Penyusun RPJMD"]);
  assert.deepEqual(pecahBukti("• SK Kepala OPD tentang Satgas SPIP\n• Berita acara/daftar hadir rapat kick-off\n• Pernyataan komitmen Kepala OPD"), [
    "SK Kepala OPD tentang Satgas SPIP", "Berita acara/daftar hadir rapat kick-off", "Pernyataan komitmen Kepala OPD",
  ]);
  assert.deepEqual(pecahBukti("Undangan; daftar hadir; berita acara"), ["Undangan", "daftar hadir", "berita acara"]);
  assert.deepEqual(pecahBukti("SK Pelaksana Kegiatan, SK Bendahara, SK Admin Pendukung"), ["SK Pelaksana Kegiatan", "SK Bendahara", "SK Admin Pendukung"]);
  assert.deepEqual(pecahBukti("Keputusan Bupati tentang Penghargaan & Sanksi KSKK"), ["Keputusan Bupati tentang Penghargaan & Sanksi KSKK"]);
  assert.deepEqual(pecahBukti(null), []);
});

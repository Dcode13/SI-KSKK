import assert from "node:assert/strict";
import { test } from "node:test";
import { bersihkanNama, deteksiJenis } from "../jenis";

const b = (...x: number[]) => new Uint8Array([...x, 0, 0, 0, 0]);

test("deteksiJenis membaca isi, bukan nama berkas", () => {
  assert.equal(deteksiJenis(b(0x25, 0x50, 0x44, 0x46, 0x2d), "sk.pdf")?.mime, "application/pdf");
  assert.equal(deteksiJenis(b(0x25, 0x50, 0x44, 0x46, 0x2d), "foto.jpg")?.ekstensi, "pdf");
  assert.equal(deteksiJenis(b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), "a.png")?.ekstensi, "png");
  assert.equal(deteksiJenis(b(0xff, 0xd8, 0xff), "a.jpeg")?.ekstensi, "jpg");
  assert.equal(deteksiJenis(b(0x50, 0x4b, 0x03, 0x04), "notulen.docx")?.ekstensi, "docx");
  assert.equal(deteksiJenis(b(0x50, 0x4b, 0x03, 0x04), "data.XLSX")?.ekstensi, "xlsx");
  assert.equal(deteksiJenis(b(0x50, 0x4b, 0x03, 0x04), "arsip.zip"), null);
  assert.equal(deteksiJenis(b(0x4d, 0x5a), "virus.pdf"), null); // MZ (exe) bernama .pdf
  assert.equal(deteksiJenis(new TextEncoder().encode("<html>"), "a.pdf"), null);
});

test("bersihkanNama membuang jalur dan karakter berbahaya", () => {
  assert.equal(bersihkanNama("C:\\Users\\x\\SK Tim.pdf"), "SK Tim.pdf");
  assert.equal(bersihkanNama("../../etc/passwd"), "passwd");
  assert.equal(bersihkanNama('a"b<c>.pdf'), "a_b_c_.pdf");
  assert.equal(bersihkanNama(""), "berkas");
});

// Angka grafik penilaian di Beranda: nilai OPD dan jumlah isian per keadaan.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { RealisasiTampil } from "@/modules/penilaian";
import { nilaiDariLangkah, type KejadianTampil } from "../ringkas";

const x = (status: RealisasiTampil["status"] | null, batas: string | null, nilai: number | null = null): KejadianTampil => ({
  ke: 1, label: null, batas, nada: "aman", labelBatas: "",
  isian: status && ({ status, hasil: nilai === null ? null : { kecepatan: nilai, ketepatan: nilai, nilai, dinilai: true } } as RealisasiTampil),
});
const l = (kunci: string, dimensiNo: number, kejadian: KejadianTampil[], dinilai = true) => ({ kunci, dimensiNo, dinilai, jenisBatas: null, kejadian });

test("kemajuan: setiap isian masuk tepat satu keadaan; kegiatan khusus tidak dihitung", () => {
  const { hasil, kemajuan } = nilaiDariLangkah(
    [
      l("a", 1, [x("terverifikasi", "2027-01-31", 100)]),
      l("b", 1, [x("diajukan", "2027-01-31"), x("diperiksa", "2027-01-31")]),
      l("c", 2, [x("dikembalikan", "2027-01-31")]),
      l("d", 2, [x(null, "2027-02-01"), x("draf", "2027-02-10"), x(null, null)]),
      l("e", 2, [x("terverifikasi", "2027-01-31", 0)], false),
    ],
    "2027-02-15",
  );
  // "d": lewat 14 hari = tidak dilaporkan; lewat 5 hari dan tanpa batas = belum dikirim.
  assert.deepEqual(kemajuan, { terverifikasi: 1, diproses: 2, dikembalikan: 1, tidakDilaporkan: 1, belum: 2 });
  assert.deepEqual(hasil.dimensi.map((d) => [d.dimensiNo, d.capaian, d.rata]), [[1, 50, 100], [2, 0, 0]]);
  assert.equal(hasil.capaian, 25);
});

// Tes Form KSKK DKP → templat rencana aksi terisi (database/seeds/dev/form-dkp.ts, form-opd.ts). Murni, tanpa database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, test } from "node:test";
import { FORM_DKP } from "../../../../database/seeds/dev/form-dkp";
import { barisForm, isiTemplatDariForm, type FormOpd } from "../form-opd";
import { bacaTemplat, buatTemplat, type IsiTemplat } from "../templat";

// Batas langkah Instrumen bertanggal tunggal untuk tahun kerja 2027 (katalog Instrumen Monev KSKK yang berlaku).
const BATAS_2027: Record<string, string> = {
  "1|25": "2027-02-15", "1|26": "2027-03-01", "1|27": "2027-07-30", "1|35": "2027-01-31",
  "2|16": "2027-06-30", "2|19|Reviu RKA Perubahan": "2027-08-01", "3|5": "2027-02-28",
  "8|1": "2027-01-31", "8|2": "2027-02-28", "8|3": "2027-01-31", "8|6": "2027-02-28", "8|7": "2027-03-31",
  "8|8|Rencana Tindak Pengendalian": "2027-04-30", "8|11|pengendalian fisik atas aset": "2027-12-31", "8|18": "2027-12-15",
  "9|8": "2027-01-10", "9|9": "2027-01-20", "9|10": "2027-02-28", "9|14": "2027-01-15", "9|18": "2027-01-30",
};

/** Templat OPD tiruan berisi semua langkah Instrumen yang dituju Form, seperti hasil dataTemplat. */
function templatTiruan(form: FormOpd = FORM_DKP): IsiTemplat {
  const dimensi = new Map<number, IsiTemplat["dimensi"][number]>();
  for (let no = 1; no <= 9; no++) dimensi.set(no, { no, nama: `Dimensi ${no}`, langkah: [], kegiatan: [] });
  const sudah = new Set<string>();
  for (const { baris } of barisForm(form)) {
    const ke = baris.ke;
    if (ke.jenis !== "rincian" || sudah.has(`${ke.dimensi}|${ke.no}|${ke.langkah}`)) continue;
    sudah.add(`${ke.dimensi}|${ke.no}|${ke.langkah}`);
    const batas = BATAS_2027[`${ke.dimensi}|${ke.no}|${ke.langkah}`] ?? BATAS_2027[`${ke.dimensi}|${ke.no}`] ?? null;
    dimensi.get(ke.dimensi)!.langkah.push({
      id: randomUUID(), kode: ke.no, langkah: `Langkah Instrumen: ${ke.langkah}`, variabel: null, sumberBukti: "Dokumen Instrumen",
      batas, batasTeks: batas ? null : "Berkelanjutan", target: "Sesuai Instrumen", rincian: [],
    });
  }
  return { opdId: randomUUID(), opdNama: "Dinas Ketahanan Pangan", tahun: 2027, dibuat: "2026-12-20", dimensi: [...dimensi.values()] };
}

describe("data Form KSKK DKP", () => {
  const semua = barisForm(FORM_DKP);

  test("8 dimensi dan 148 baris sesuai Form (15, 25, 15, 24, 16, 19, 17, 17)", () => {
    assert.equal(FORM_DKP.dimensi.length, 8);
    assert.equal(semua.length, 148);
    assert.deepEqual(FORM_DKP.dimensi.map((d) => d.kelompok.reduce((n, k) => n + k.baris.length, 0)), [15, 25, 15, 24, 16, 19, 17, 17]);
  });

  test("kode unik dan diawali kode kelompoknya; batas tanggal sah", () => {
    assert.equal(new Set(semua.map((x) => x.baris.kode)).size, 148);
    for (const { kelompok, baris } of semua) {
      assert.ok(baris.kode.startsWith(`${kelompok.kode}.`), baris.kode);
      assert.match(baris.batas, /^\d{2}\/\d{2}\/\d{4}$/, baris.kode);
    }
  });

  test("dimensi 7 dan 8 Form masuk D8 dan D9 aplikasi; program teknis pangan menjadi kegiatan khusus", () => {
    const khusus = semua.filter((x) => x.baris.ke.jenis === "khusus");
    assert.equal(khusus.length, 46);
    for (const { dimensi, baris } of khusus) assert.equal(baris.ke.dimensi, dimensi.no <= 6 ? dimensi.no : dimensi.no + 1, baris.kode);
    for (const kode of ["4.2", "4.3", "4.4", "4.5"]) {
      assert.ok(semua.filter((x) => x.kelompok.kode === kode).every((x) => x.baris.ke.jenis === "khusus"), kode);
    }
  });
});

describe("isiTemplatDariForm", () => {
  test("102 rincian pada langkah Instrumen dan 46 kegiatan khusus baru, tanpa galat", () => {
    const h = isiTemplatDariForm(templatTiruan(), FORM_DKP);
    assert.deepEqual(h.galat, []);
    assert.equal(h.pemetaan.filter((p) => p.jenis === "rincian").length, 102);
    assert.equal(h.templat.dimensi.flatMap((d) => d.langkah.flatMap((l) => l.rincian)).length, 102);
    const kegiatan = h.templat.dimensi.flatMap((d) => d.kegiatan);
    assert.equal(kegiatan.length, 46);
    assert.ok(kegiatan.every((k) => k.id === "" && k.status === ""));
  });

  test("rencana tanggal yang melewati batas Instrumen disesuaikan ke batas itu", () => {
    const h = isiTemplatDariForm(templatTiruan(), FORM_DKP);
    const sesuai = h.pemetaan.filter((p) => p.disesuaikan);
    assert.deepEqual(sesuai.map((p) => p.kode), ["1.1.1", "1.1.2", "1.1.3", "1.1.5", "2.2.4", "2.7.1", "7.4.4", "8.3.2", "8.3.3", "8.4.3", "8.5.1"]);
    const p111 = sesuai[0]!;
    assert.deepEqual([p111.batasForm, p111.tanggal, p111.batasInstrumen], ["2027-04-30", "2027-02-15", "2027-02-15"]);
    for (const d of h.templat.dimensi) for (const l of d.langkah) for (const r of l.rincian) if (l.batas && r.tanggal) assert.ok(r.tanggal <= l.batas, r.kode ?? "");
    // No. asli ganda di satu dimensi dibedakan dari nama langkahnya.
    assert.match(h.pemetaan.find((p) => p.kode === "2.2.4")!.langkah!.nama, /Reviu RKA Perubahan/);
    assert.match(h.pemetaan.find((p) => p.kode === "7.5.1")!.langkah!.nama, /Tindak Lanjut LHP/);
  });

  test("lolos pembacaan templat aplikasi: unduh-isi-unggah tanpa kesalahan", async () => {
    const h = isiTemplatDariForm(templatTiruan(), FORM_DKP);
    const b = await bacaTemplat(await buatTemplat(h.templat));
    assert.deepEqual(b.galat, []);
    assert.equal(b.rincian.length, 102);
    assert.equal(b.kegiatan.length, 46);
    assert.ok(b.kegiatan.every((k) => k.id === null && k.batas));
    const r = b.rincian.find((x) => x.kode === "8.5.3")!;
    assert.deepEqual([r.tanggal, r.sumberBukti], ["2027-02-28", "LK final; pernyataan tanggung jawab"]);
  });

  test("aman dijalankan ulang: rincian tidak ganda, kegiatan draf diperbarui, yang disahkan dilewati", () => {
    const pertama = isiTemplatDariForm(templatTiruan(), FORM_DKP).templat;
    const d4 = pertama.dimensi.find((d) => d.no === 4)!;
    Object.assign(d4.kegiatan.find((k) => k.kode === "4.2.1")!, { id: randomUUID(), status: "disahkan", target: "lama" });
    Object.assign(d4.kegiatan.find((k) => k.kode === "4.2.2")!, { id: randomUUID(), status: "draf", target: "lama" });
    const kedua = isiTemplatDariForm(pertama, FORM_DKP);
    assert.deepEqual(kedua.galat, []);
    assert.equal(kedua.templat.dimensi.flatMap((d) => d.langkah.flatMap((l) => l.rincian)).length, 102);
    const k = kedua.templat.dimensi.find((d) => d.no === 4)!.kegiatan;
    assert.equal(k.length, 16);
    assert.equal(k.find((x) => x.kode === "4.2.1")!.target, "lama");
    assert.equal(k.find((x) => x.kode === "4.2.2")!.target, "100% periode terisi tepat waktu");
    assert.equal(kedua.pemetaan.find((p) => p.kode === "4.2.1")!.dilewati, true);
  });

  test("langkah tujuan yang tidak berlaku bagi OPD dan tahun yang berbeda ditolak", () => {
    const t = templatTiruan();
    t.dimensi.find((d) => d.no === 1)!.langkah = t.dimensi.find((d) => d.no === 1)!.langkah.filter((l) => l.kode !== "25");
    const h = isiTemplatDariForm(t, FORM_DKP);
    assert.equal(h.galat.length, 1);
    assert.match(h.galat[0]!, /^1\.1\.1: langkah Instrumen dimensi 1 no\. 25/);
    assert.match(isiTemplatDariForm(templatTiruan(), { ...FORM_DKP, tahun: 2028 }).galat[0]!, /tahun kerja 2028/);
  });
});

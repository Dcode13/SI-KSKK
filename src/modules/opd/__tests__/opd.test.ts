// Tes pengelolaan OPD oleh Admin (keputusan 0010) terhadap PostgreSQL sungguhan.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { lewatiTanpaDb, SANDI_UJI, siapkanDbUji } from "../../../../tests/helpers/db";
import { AksesDitolak } from "@/core/auth/galat";
import type { PenggunaSesi } from "@/core/auth/peran";
import { ambilPenggunaDariToken } from "@/core/auth/sesi";
import type { Db } from "@/core/db";
import { masuk } from "@/modules/autentikasi/service";
import { aturAktifOpd, dataOpd, hapusOpd, tambahOpd, ubahOpd } from "../service";
import { uraiDaftar, usulanKode } from "../urai";

const klien = { ip: null, userAgent: "tes" };

describe("urai daftar OPD (murni)", () => {
  test("titik koma, tab Excel, nomor urut, dan baris kosong", () => {
    const r = uraiDaftar("Dinas Perhubungan ; Dishub\n\n2\tSekretariat DPRD\tSetwan\n3. Kecamatan Kwandang\r\nKecamatan Anggrek | Kec. Anggrek");
    assert.deepEqual(r.galat, []);
    assert.deepEqual(r.baris.map((b) => [b.nama, b.singkatan, b.kode]), [
      ["Dinas Perhubungan", "Dishub", "dishub"], ["Sekretariat DPRD", "Setwan", "setwan"], ["Kecamatan Kwandang", null, "kecamatan-kwandang"], ["Kecamatan Anggrek", "Kec. Anggrek", "kec-anggrek"],
    ]);
  });
  test("kode kembar diberi angka dan selalu sesuai aturan database", () => {
    const r = uraiDaftar("Dinas Alfa Satu ; DKP\nDinas Beta Dua ; DKP", new Set(["dkp"]));
    assert.deepEqual(r.baris.map((b) => b.kode), ["dkp-2", "dkp-3"]);
    for (const n of ["Kecamatan Gentuma Raya Kabupaten Gorontalo Utara", "Dinas PU & PR (Cipta Karya)", "Éks Dinas"]) assert.match(usulanKode(n), /^[a-z0-9-]{2,30}$/);
  });
  test("kesalahan menyebut barisnya", () => {
    const r = uraiDaftar("abc\nDinas Sosial Baru\ndinas sosial baru\nSatu dua tiga ; a ; b");
    assert.equal(r.baris.length, 1);
    assert.equal(r.galat.length, 3);
    assert.match(r.galat[0]!, /^Baris 1/);
    assert.equal(uraiDaftar("  \n ").galat.length, 1);
  });
});

describe("kelola OPD (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let admin: PenggunaSesi;
  const coba = (pengenal: string) => masuk({ pengenal, sandi: SANDI_UJI }, klien);
  const sesi = async (n: string) => { const r = await coba(n); assert.ok(r.ok); return { token: r.token, u: (await ambilPenggunaDariToken(r.token))! }; };
  const id = async (kode: string) => (await d.selectFrom("opd").select("id").where("kode", "=", kode).executeTakeFirstOrThrow()).id;

  before(async () => {
    d = await siapkanDbUji();
    admin = (await sesi("admin")).u;
  });
  after(async () => {
    await d?.destroy();
  });

  test("tambah banyak: semua atau tidak sama sekali; nama ganda ditolak", async () => {
    const awal = (await dataOpd(admin)).opd.length;
    const gagal = await tambahOpd(admin, "Dinas Perhubungan ; Dishub\nDINAS PERTANIAN", klien);
    assert.ok(!gagal.ok && gagal.rincian!.some((g) => /Dinas Pertanian" sudah ada/.test(g)));
    assert.equal((await dataOpd(admin)).opd.length, awal);
    assert.ok((await tambahOpd(admin, "Dinas Perhubungan ; Dishub\nKecamatan Kwandang", klien)).ok);
    const x = await dataOpd(admin);
    assert.equal(x.opd.length, awal + 2);
    assert.ok(x.jumlah.tanpaAkun >= 2);
  });

  test("ubah: nama dan kode ganda ditolak dengan kolom yang jelas", async () => {
    const i = await id("dishub");
    const dasar = { id: i, nama: "Dinas Perhubungan dan Kominfo", singkatan: null, kode: "dishubkominfo" };
    assert.ok((await ubahOpd(admin, dasar, klien)).ok);
    const n = await ubahOpd(admin, { ...dasar, nama: "dinas kesehatan" }, klien);
    assert.ok(!n.ok && n.kolom === "nama");
    const k = await ubahOpd(admin, { ...dasar, kode: "dinkes" }, klien);
    assert.ok(!k.ok && k.kolom === "kode");
  });

  test("nonaktif: akun OPD langsung keluar dan tidak bisa masuk; akun rangkap tetap masuk dengan peran lain; aktif lagi pulih", async () => {
    const op = await sesi("operator.dkp");
    const dkp = await id("dkp");
    assert.ok((await aturAktifOpd(admin, dkp, false, klien)).ok);
    assert.equal(await ambilPenggunaDariToken(op.token), null);
    assert.equal((await coba("operator.dkp")).ok, false);
    assert.equal((await aturAktifOpd(admin, dkp, false, klien)).ok, false);
    assert.ok((await aturAktifOpd(admin, await id("bappeda"), false, klien)).ok);
    assert.deepEqual([...new Set((await sesi("kepala.bappeda")).u.semuaPeran.map((p) => p.peran))], ["koordinator"]);
    assert.ok((await aturAktifOpd(admin, dkp, true, klien)).ok);
    assert.equal((await sesi("operator.dkp")).u.semuaPeran[0]!.opdId, dkp);
  });

  test("hapus hanya bila belum pernah dipakai", async () => {
    const r = await hapusOpd(admin, await id("dkp"), klien);
    assert.ok(!r.ok && /Nonaktifkan saja/.test(r.pesan));
    assert.ok((await hapusOpd(admin, await id("kecamatan-kwandang"), klien)).ok);
    assert.equal((await dataOpd(admin)).opd.some((o) => o.kode === "kecamatan-kwandang"), false);
  });

  test("hanya Admin", async () => {
    const i = await id("dinkes");
    for (const n of ["sekretariat", "sekretaris", "operator.dkp"]) {
      const { u } = await sesi(n);
      await assert.rejects(dataOpd(u), AksesDitolak);
      await assert.rejects(tambahOpd(u, "Dinas Selundupan", klien), AksesDitolak);
      await assert.rejects(aturAktifOpd(u, i, false, klien), AksesDitolak);
      await assert.rejects(hapusOpd(u, i, klien), AksesDitolak);
    }
  });
});

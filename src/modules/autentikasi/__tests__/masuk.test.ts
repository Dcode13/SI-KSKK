// Tes integrasi alur masuk terhadap PostgreSQL sungguhan (database *_test).
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { sql } from "kysely";
import { lewatiTanpaDb, SANDI_UJI, siapkanDbUji } from "../../../../tests/helpers/db";
import { aturEnv } from "../../../../tests/helpers/env";
import { KEBIJAKAN } from "@/core/auth/kebijakan";
import { ambilPenggunaDariToken } from "@/core/auth/sesi";
import type { KodePeran } from "@/core/auth/peran";
import type { Db } from "@/core/db";
import { AKUN_UJI } from "../akun-uji";
import { dataMasukCepat, gantiPeran, gantiSandi, keluar, masuk, masukCepat, PESAN } from "../service";

const klien = { ip: "10.0.0.1", userAgent: "tes" };

describe("autentikasi (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;

  before(async () => {
    d = await siapkanDbUji();
  });
  after(async () => {
    await d?.destroy();
  });
  beforeEach(async () => {
    await d.deleteFrom("percobaan_masuk").execute();
    await d.updateTable("pengguna").set({ gagal_masuk: 0, terkunci_sampai: null, aktif: true }).execute();
  });

  test("masuk dengan username (huruf besar tetap cocok) lalu token dikenali", async () => {
    const r = await masuk({ pengenal: "Sekretariat", sandi: SANDI_UJI }, klien);
    assert.ok(r.ok);
    const u = await ambilPenggunaDariToken(r.token);
    assert.equal(u?.username, "sekretariat");
    assert.equal(u?.peranAktif, "sekretariat");
    const audit = await d.selectFrom("log_audit").select("aksi").where("aksi", "=", "autentikasi.masuk").execute();
    assert.ok(audit.length >= 1);
  });

  test("masuk dengan NIP; akun multi-peran mendapat semua cakupan", async () => {
    const r = await masuk({ pengenal: "197203152000031002", sandi: SANDI_UJI }, klien);
    assert.ok(r.ok);
    const u = await ambilPenggunaDariToken(r.token);
    assert.equal(u?.peranAktif, "koordinator");
    assert.deepEqual(u?.semuaPeran.filter((c) => c.peran === "koordinator").map((c) => c.dimensiNo), [1, 9]);
    assert.ok(u?.semuaPeran.some((c) => c.peran === "kepala_opd" && c.opdNama?.includes("Perencanaan")));
  });

  test("masuk dengan email (huruf besar tetap cocok); email tak terdaftar ditolak", async () => {
    await d.updateTable("pengguna").set({ email: "bupati@contoh.go.id" }).where("username", "=", "bupati").execute();
    const r = await masuk({ pengenal: "Bupati@Contoh.go.id", sandi: SANDI_UJI }, klien);
    assert.ok(r.ok);
    assert.equal((await ambilPenggunaDariToken(r.token))?.username, "bupati");
    const lain = await masuk({ pengenal: "ketua@contoh.go.id", sandi: SANDI_UJI }, klien);
    assert.deepEqual(lain, { ok: false, pesan: PESAN.gagal });
  });

  test("email di database wajib huruf kecil, berformat email, dan unik", async () => {
    const atur = (username: string, email: string) => d.updateTable("pengguna").set({ email }).where("username", "=", username).execute();
    await assert.rejects(atur("ketua", "Ketua@contoh.go.id"), /pengguna_email_format/);
    await assert.rejects(atur("ketua", "bukan-email"), /pengguna_email_format/);
    await atur("ketua", "ketua@contoh.go.id");
    await assert.rejects(atur("sekretaris", "ketua@contoh.go.id"), /pengguna_email_unik/);
  });

  test("pesan gagal sama untuk akun tidak ada, sandi salah, dan akun nonaktif", async () => {
    const tidakAda = await masuk({ pengenal: "tidak.ada", sandi: "x" }, klien);
    const salah = await masuk({ pengenal: "ketua", sandi: "salah" }, klien);
    await d.updateTable("pengguna").set({ aktif: false }).where("username", "=", "bupati").execute();
    const nonaktif = await masuk({ pengenal: "bupati", sandi: SANDI_UJI }, klien);
    for (const r of [tidakAda, salah, nonaktif]) assert.deepEqual(r, { ok: false, pesan: PESAN.gagal });
  });

  test(`akun terkunci setelah ${KEBIJAKAN.maksGagalAkun} kali salah, sandi benar pun ditolak`, async () => {
    for (let i = 0; i < KEBIJAKAN.maksGagalAkun; i++) {
      await masuk({ pengenal: "sekretaris", sandi: "salah" }, { ...klien, ip: `10.0.1.${i}` });
    }
    const p = await d.selectFrom("pengguna").select(["terkunci_sampai", "gagal_masuk"]).where("username", "=", "sekretaris").executeTakeFirstOrThrow();
    assert.ok(p.terkunci_sampai && p.terkunci_sampai.getTime() > Date.now());
    assert.equal(p.gagal_masuk, 0);
    const r = await masuk({ pengenal: "sekretaris", sandi: SANDI_UJI }, klien);
    assert.equal(r.ok, false);
  });

  test(`IP diblokir setelah ${KEBIJAKAN.maksGagalIp} percobaan gagal`, async () => {
    for (let i = 0; i < KEBIJAKAN.maksGagalIp; i++) {
      await d.insertInto("percobaan_masuk").values({ pengenal: `x${i}`, ip: "10.9.9.9", berhasil: false }).execute();
    }
    const r = await masuk({ pengenal: "ketua", sandi: SANDI_UJI }, { ...klien, ip: "10.9.9.9" });
    assert.deepEqual(r, { ok: false, pesan: PESAN.ipDiblokir });
  });

  test("sesi yang menganggur terlalu lama, dicabut, atau milik akun nonaktif tidak berlaku", async () => {
    const r = await masuk({ pengenal: "ketua", sandi: SANDI_UJI }, klien);
    assert.ok(r.ok);
    const u = await ambilPenggunaDariToken(r.token);
    assert.ok(u);

    await d.updateTable("sesi").set({ aktif_terakhir: sql<Date>`now() - make_interval(mins => ${KEBIJAKAN.idleMenit + 1})` }).where("id", "=", u.sesiId).execute();
    assert.equal(await ambilPenggunaDariToken(r.token), null);

    const r2 = await masuk({ pengenal: "ketua", sandi: SANDI_UJI }, klien);
    assert.ok(r2.ok);
    const u2 = await ambilPenggunaDariToken(r2.token);
    assert.ok(u2);
    await keluar(u2, klien);
    assert.equal(await ambilPenggunaDariToken(r2.token), null);

    const r3 = await masuk({ pengenal: "ketua", sandi: SANDI_UJI }, klien);
    assert.ok(r3.ok);
    await d.updateTable("pengguna").set({ aktif: false }).where("username", "=", "ketua").execute();
    assert.equal(await ambilPenggunaDariToken(r3.token), null);
  });

  test("ganti peran hanya ke peran yang dimiliki", async () => {
    const r = await masuk({ pengenal: "kepala.bappeda", sandi: SANDI_UJI }, klien);
    assert.ok(r.ok);
    const u = (await ambilPenggunaDariToken(r.token))!;
    assert.equal(await gantiPeran(u, "sekretariat", klien), false);
    assert.equal(await gantiPeran(u, "kepala_opd", klien), true);
    assert.equal((await ambilPenggunaDariToken(r.token))?.peranAktif, "kepala_opd");
  });

  test("ganti sandi: cek sandi lama, tolak sandi = username, cabut sesi lain", async () => {
    const a = await masuk({ pengenal: "operator.dkp", sandi: SANDI_UJI }, klien);
    const b = await masuk({ pengenal: "operator.dkp", sandi: SANDI_UJI }, klien);
    assert.ok(a.ok && b.ok);
    const u = (await ambilPenggunaDariToken(a.token))!;

    const salahLama = await gantiSandi(u, { sandiLama: "salah", sandiBaru: "baru-sekali-123", konfirmasi: "baru-sekali-123" }, klien);
    assert.equal(salahLama.ok, false);
    const samaUser = await gantiSandi(u, { sandiLama: SANDI_UJI, sandiBaru: "operator.dkp", konfirmasi: "operator.dkp" }, klien);
    assert.equal(samaUser.ok, false);

    const ok = await gantiSandi(u, { sandiLama: SANDI_UJI, sandiBaru: "baru-sekali-123", konfirmasi: "baru-sekali-123" }, klien);
    assert.ok(ok.ok);
    assert.ok(await ambilPenggunaDariToken(a.token), "sesi yang dipakai tetap berlaku");
    assert.equal(await ambilPenggunaDariToken(b.token), null, "sesi lain dicabut");
    assert.ok((await masuk({ pengenal: "operator.dkp", sandi: "baru-sekali-123" }, klien)).ok);
  });

  test("masuk cepat: tombol per peran utama, akun aktif lain di daftar pilihan; akun nonaktif tidak tampil", async () => {
    const bkeu = await d.selectFrom("opd").select("id").where("kode", "=", "bkeu").executeTakeFirstOrThrow();
    const tambahan: [string, string, { peran: KodePeran; opd_id: string | null; dimensi_no: number | null }[]][] = [
      ["wabup", "Wakil Bupati", [{ peran: "pengarah", opd_id: null, dimensi_no: null }]],
      ["kepala.bkeu", "Kepala Badan Keuangan", [
        { peran: "koordinator", opd_id: null, dimensi_no: 6 }, { peran: "koordinator", opd_id: null, dimensi_no: 2 },
        { peran: "kepala_opd", opd_id: bkeu.id, dimensi_no: null }]],
      ["operator.bkeu", "Operator Badan Keuangan", [{ peran: "operator", opd_id: bkeu.id, dimensi_no: null }]],
    ];
    for (const [username, nama, peran] of tambahan) {
      const { id } = await d.insertInto("pengguna").values({ username, nama, hash_sandi: "x" }).returning("id").executeTakeFirstOrThrow();
      await d.insertInto("peran_pengguna").values(peran.map((p) => ({ pengguna_id: id, ...p }))).execute();
    }

    const x = (await dataMasukCepat())!;
    assert.equal(x.produksi, false);
    assert.deepEqual(x.utama, AKUN_UJI.map((a) => ({ username: a.username, label: a.label })), "9 tombol, urut AKUN_UJI");
    assert.deepEqual(x.lain.map((k) => [k.judul, k.akun.map((a) => [a.username, a.label, a.ket])]), [
      ["Pengarah", [["wabup", "Wakil Bupati", null]]],
      ["Koordinator Dimensi", [["kepala.bkeu", "Kepala Badan Keuangan", "D2, D6 + Kepala OPD"]]],
      ["Badan Keuangan", [
        ["kepala.bkeu", "Kepala OPD", "Kepala Badan Keuangan, juga anggota Tim"],
        ["operator.bkeu", "Operator OPD", "Operator Badan Keuangan"]]],
    ], "akun yang sudah jadi tombol tidak diulang di daftar");

    await d.updateTable("pengguna").set({ aktif: false }).where("username", "=", "bupati").execute();
    assert.ok(!(await dataMasukCepat())!.utama.some((a) => a.username === "bupati"));
    assert.equal((await masukCepat("bupati", klien)).ok, false);
    assert.equal((await masukCepat("tidak.ada", klien)).ok, false);
    const r = await masukCepat("ketua", klien);
    assert.ok(r.ok);
    assert.equal((await ambilPenggunaDariToken(r.token))?.peranAktif, "ketua");
    assert.ok(await d.selectFrom("log_audit").select("id").where("aksi", "=", "autentikasi.masuk-cepat").executeTakeFirst());
  });

  test("masuk cepat di produksi: mati tanpa MASUK_CEPAT=aktif, dan server ikut menolak", async () => {
    let pulihkan = aturEnv({ NODE_ENV: "production", MASUK_CEPAT: undefined });
    try {
      assert.equal(await dataMasukCepat(), null);
      await assert.rejects(masukCepat("ketua", klien), /tidak aktif/);
    } finally {
      pulihkan();
    }
    pulihkan = aturEnv({ NODE_ENV: "production", MASUK_CEPAT: "aktif" });
    try {
      assert.equal((await dataMasukCepat())?.produksi, true);
      assert.ok((await masukCepat("ketua", klien)).ok);
    } finally {
      pulihkan();
    }
  });

  test("database menolak peran tanpa cakupan yang benar dan menolak ubah log audit", async () => {
    const p = await d.selectFrom("pengguna").select("id").where("username", "=", "ketua").executeTakeFirstOrThrow();
    await assert.rejects(d.insertInto("peran_pengguna").values({ pengguna_id: p.id, peran: "operator", opd_id: null, dimensi_no: null }).execute());
    await assert.rejects(d.insertInto("peran_pengguna").values({ pengguna_id: p.id, peran: "ketua", opd_id: null, dimensi_no: 3 }).execute());
    await assert.rejects(d.updateTable("log_audit").set({ aksi: "x.y" }).execute());
    await assert.rejects(d.deleteFrom("log_audit").execute());
  });
});

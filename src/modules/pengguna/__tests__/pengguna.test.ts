// Tes pengelolaan akun oleh Admin terhadap PostgreSQL sungguhan.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { lewatiTanpaDb, SANDI_UJI, siapkanDbUji } from "../../../../tests/helpers/db";
import { AksesDitolak } from "@/core/auth/galat";
import type { PenggunaSesi } from "@/core/auth/peran";
import { ambilPenggunaDariToken } from "@/core/auth/sesi";
import type { Db } from "@/core/db";
import { masuk } from "@/modules/autentikasi/service";
import { dataAntrean } from "@/modules/penilaian/pemeriksaan";
import { dataRekapNilai } from "@/modules/penilaian/rekap";
import { dataPengguna } from "../data";
import { buatSandiSementara } from "../sandi-sementara";
import { skemaAkunBaru, type InputAkunBaru } from "../schema";
import { aturAktif, buatAdminPertama, buatAkun, resetSandi, ubahAkun } from "../service";

// Tanpa IP: banyak percobaan masuk yang sengaja gagal tidak memicu blokir IP.
const klien = { ip: null, userAgent: "tes" };
const TAK_DIKENAL = "11111111-1111-4111-8111-111111111111";

test("kata sandi sementara: acak, tanpa karakter yang mudah tertukar", () => {
  const s = new Set(Array.from({ length: 200 }, buatSandiSementara));
  assert.equal(s.size, 200);
  for (const x of s) assert.match(x, /^[a-hjkmnp-z2-9]{4}-[a-hjkmnp-z2-9]{4}-[a-hjkmnp-z2-9]{4}$/);
});

test("skema: username dan email dirapikan, NIP 18 angka atau kosong, cakupan sesuai peran", () => {
  const dasar = { opdId: TAK_DIKENAL, peran: "operator", nama: "Operator Uji", username: " Operator.Uji ", nip: "", email: "", jabatan: "" };
  const v = skemaAkunBaru.parse(dasar);
  assert.equal(v.username, "operator.uji");
  assert.equal(v.nip, null);
  assert.equal(v.email, null);
  assert.equal(skemaAkunBaru.parse({ ...dasar, email: " Operator.Uji@Contoh.go.id " }).email, "operator.uji@contoh.go.id");
  assert.equal(skemaAkunBaru.parse({ ...dasar, nip: "19750101 200003 1 001" }).nip, "197501012000031001");
  for (const salah of [{ nip: "123" }, { username: "ada spasi" }, { username: "197501012000031001" }, { peran: "bukan-peran" }, { opdId: "" }, { peran: "koordinator", dimensi: [] }, { peran: "koordinator", dimensi: ["10"] }, { nama: " " }, { email: "bukan-email" }, { email: "a@b" }, { email: "dua@@contoh.go.id" }, { email: `${"a".repeat(50)}@contoh.go.id` }]) {
    assert.equal(skemaAkunBaru.safeParse({ ...dasar, ...salah }).success, false, JSON.stringify(salah));
  }
  assert.deepEqual(skemaAkunBaru.parse({ ...dasar, opdId: "", peran: "koordinator", dimensi: ["2", "6"] }).dimensi, [2, 6]);
  assert.equal(skemaAkunBaru.parse({ ...dasar, opdId: "", peran: "sekretaris" }).opdId, null);
});

describe("pengguna (integrasi)", { skip: lewatiTanpaDb }, () => {
  let d: Db;
  let sekretariat: PenggunaSesi;
  let admin: PenggunaSesi;
  let dinkes: string;

  const coba = (pengenal: string, sandi = SANDI_UJI) => masuk({ pengenal, sandi }, klien);
  async function sesi(username: string): Promise<PenggunaSesi> {
    const r = await coba(username);
    assert.ok(r.ok);
    return (await ambilPenggunaDariToken(r.token))!;
  }
  const idDari = async (username: string) => (await d.selectFrom("pengguna").select("id").where("username", "=", username).executeTakeFirstOrThrow()).id;
  const akun = (x: Partial<InputAkunBaru> = {}): InputAkunBaru => ({ opdId: dinkes, dimensi: [], peran: "operator", nama: "Operator Dinkes", username: "operator.dinkes", nip: null, email: null, jabatan: null, ...x });

  before(async () => {
    d = await siapkanDbUji();
    sekretariat = await sesi("sekretariat");
    admin = await sesi("admin");
    dinkes = (await d.selectFrom("opd").select("id").where("kode", "=", "dinkes").executeTakeFirstOrThrow()).id;
  });
  after(async () => {
    await d?.destroy();
  });

  test("buat akun: bisa masuk, wajib ganti sandi, terikat ke OPD; sandi tidak tercatat di audit", async () => {
    const r = await buatAkun(admin, akun(), klien);
    assert.ok(r.ok);
    const m = await coba("operator.dinkes", r.sandi);
    assert.ok(m.ok);
    assert.equal(m.wajibGantiSandi, true);
    const u = (await ambilPenggunaDariToken(m.token))!;
    assert.equal(u.peranAktif, "operator");
    assert.equal(u.semuaPeran[0]!.opdId, dinkes);
    const audit = await d.selectFrom("log_audit").selectAll().where("aksi", "=", "pengguna.buat").execute();
    assert.equal(audit.length, 1);
    assert.equal(JSON.stringify(audit).includes(r.sandi), false);
  });

  test("username dan NIP ganda ditolak dengan kolom yang jelas; OPD tak dikenal ditolak", async () => {
    const a = await buatAkun(admin, akun(), klien);
    assert.ok(!a.ok && a.kolom === "username");
    const b = await buatAkun(admin, akun({ username: "lain.dinkes", nip: "197501012000031001" }), klien);
    assert.ok(!b.ok && b.kolom === "nip");
    const c = await buatAkun(admin, akun({ username: "lain.dinkes", opdId: TAK_DIKENAL }), klien);
    assert.ok(!c.ok && c.kolom === "opdId");
    const dua = await Promise.all([1, 2].map(() => buatAkun(admin, akun({ username: "bersamaan" }), klien)));
    assert.equal(dua.filter((x) => x.ok).length, 1);
  });

  test("tangguhkan mengeluarkan pengguna dan menolak masuk; aktifkan membuka lagi", async () => {
    const id = await idDari("operator.dkp");
    const m = await coba("operator.dkp");
    assert.ok(m.ok);
    assert.ok((await aturAktif(admin, id, false, klien)).ok);
    assert.equal(await ambilPenggunaDariToken(m.token), null);
    assert.equal((await coba("operator.dkp")).ok, false);
    assert.equal((await aturAktif(admin, id, false, klien)).ok, false);
    assert.equal((await resetSandi(admin, id, klien)).ok, false);
    assert.ok((await aturAktif(admin, id, true, klien)).ok);
    assert.equal(await ambilPenggunaDariToken(m.token), null, "sesi lama tidak hidup lagi");
    assert.ok((await coba("operator.dkp")).ok);
  });

  test("reset sandi: sandi lama mati, sesi dicabut, sandi sementara wajib diganti", async () => {
    const lama = await coba("kepala.dkp");
    assert.ok(lama.ok);
    const r = await resetSandi(admin, await idDari("kepala.dkp"), klien);
    assert.ok(r.ok);
    assert.equal(await ambilPenggunaDariToken(lama.token), null);
    assert.equal((await coba("kepala.dkp")).ok, false);
    const baru = await coba("kepala.dkp", r.sandi);
    assert.ok(baru.ok && baru.wajibGantiSandi);
  });

  test("ubah data: tersimpan; NIP atau email milik akun lain ditolak; email bisa dikosongkan", async () => {
    const id = await idDari("operator.dkp");
    const baru = { nama: "Operator Baru", nip: "199001012015011001", email: "operator.dkp@contoh.go.id", jabatan: "Analis" };
    assert.ok((await ubahAkun(admin, { id, ...baru }, klien)).ok);
    assert.deepEqual(await d.selectFrom("pengguna").select(["nama", "nip", "email", "jabatan"]).where("id", "=", id).executeTakeFirstOrThrow(), baru);
    assert.ok((await coba("operator.dkp@contoh.go.id")).ok, "email baru langsung bisa dipakai masuk");
    const r = await ubahAkun(admin, { id, ...baru, nip: "197501012000031001" }, klien);
    assert.ok(!r.ok && r.kolom === "nip");
    await d.updateTable("pengguna").set({ email: "kepala.dkp@contoh.go.id" }).where("username", "=", "kepala.dkp").execute();
    const e = await ubahAkun(admin, { id, ...baru, email: "kepala.dkp@contoh.go.id" }, klien);
    assert.ok(!e.ok && e.kolom === "email");
    assert.ok((await ubahAkun(admin, { id, ...baru, email: null }, klien)).ok);
    assert.equal((await d.selectFrom("pengguna").select("email").where("id", "=", id).executeTakeFirstOrThrow()).email, null);
    const audit = await d.selectFrom("log_audit").select(["data_lama", "data_baru"]).where("aksi", "=", "pengguna.ubah").where("entitas_id", "=", id).execute();
    assert.ok(audit.some((a) => JSON.stringify(a.data_lama).includes("operator.dkp@contoh.go.id")));
  });

  test("buat akun dengan email: bisa masuk pakai email; email ganda ditolak, juga saat bersamaan", async () => {
    const r = await buatAkun(admin, akun({ username: "operator.surel", email: "operator.surel@contoh.go.id" }), klien);
    assert.ok(r.ok && r.email === "operator.surel@contoh.go.id");
    assert.ok((await coba("Operator.Surel@Contoh.go.id", r.sandi)).ok);
    const ganda = await buatAkun(admin, akun({ username: "operator.surel2", email: "operator.surel@contoh.go.id" }), klien);
    assert.ok(!ganda.ok && ganda.kolom === "email");
    const dua = await Promise.all(["a", "b"].map((x) => buatAkun(admin, akun({ username: `surel.${x}`, email: "bersamaan@contoh.go.id" }), klien)));
    assert.equal(dua.filter((x) => x.ok).length, 1);
    assert.ok(dua.some((x) => !x.ok && x.kolom === "email"));
    const x = await dataPengguna(admin);
    assert.equal(x.semua.find((a) => a.username === "operator.surel")?.email, "operator.surel@contoh.go.id");
  });

  test("Admin: membuat akun Tim, termasuk koordinator rangkap Kepala OPD", async () => {
    const r = await buatAkun(admin, akun({ username: "sekretaris.dua", peran: "sekretaris", opdId: null }), klien);
    assert.ok(r.ok);
    const m = await coba("sekretaris.dua", r.sandi);
    assert.ok(m.ok);
    assert.deepEqual((await ambilPenggunaDariToken(m.token))!.semuaPeran.map((p) => [p.peran, p.opdId]), [["sekretaris", null]]);

    const bkeu = (await d.selectFrom("opd").select("id").where("kode", "=", "bkeu").executeTakeFirstOrThrow()).id;
    const k = await buatAkun(admin, akun({ username: "kaban.keuangan", peran: "koordinator", dimensi: [6, 2, 2], opdId: bkeu }), klien);
    assert.ok(k.ok);
    const mk = await coba("kaban.keuangan", k.sandi);
    assert.ok(mk.ok);
    const peran = (await ambilPenggunaDariToken(mk.token))!.semuaPeran;
    assert.deepEqual(peran.filter((p) => p.peran === "koordinator").map((p) => p.dimensiNo), [2, 6]);
    assert.ok(peran.some((p) => p.peran === "kepala_opd" && p.opdId === bkeu));
    const tanpa = await buatAkun(admin, akun({ username: "tanpa.dimensi", peran: "koordinator", opdId: null }), klien);
    assert.ok(!tanpa.ok && tanpa.kolom === "dimensi");
  });

  test("Admin: mengelola akun Tim dan dinas, tetapi bukan akunnya sendiri", async () => {
    const id = await idDari("ketua");
    assert.ok((await aturAktif(admin, id, false, klien)).ok);
    assert.equal((await coba("ketua")).ok, false);
    assert.ok((await aturAktif(admin, id, true, klien)).ok);
    assert.ok((await coba("ketua")).ok);
    assert.ok((await resetSandi(admin, await idDari("kepala.bappeda"), klien)).ok);
    assert.ok((await aturAktif(admin, await idDari("operator.dinkes"), false, klien)).ok);
    assert.equal((await aturAktif(admin, admin.id, false, klien)).ok, false);
    assert.equal((await resetSandi(admin, admin.id, klien)).ok, false);
    assert.ok((await coba("admin")).ok);
    const x = await dataPengguna(admin);
    assert.ok(x.semua.every((a) => a.bisaDikelola !== a.sendiri));
  });

  test("Admin tidak boleh merangkap peran lain (database) dan tidak ikut memeriksa atau menilai", async () => {
    await assert.rejects(d.insertInto("peran_pengguna").values({ pengguna_id: admin.id, peran: "sekretaris", opd_id: null, dimensi_no: null }).execute(), /tidak boleh dirangkap/);
    await assert.rejects(d.insertInto("peran_pengguna").values({ pengguna_id: sekretariat.id, peran: "admin", opd_id: null, dimensi_no: null }).execute(), /tidak boleh dirangkap/);
    const hariIni = "2026-12-19";
    await assert.rejects(dataAntrean(admin, hariIni), AksesDitolak);
    await assert.rejects(dataRekapNilai(admin, hariIni), AksesDitolak);
  });

  test("admin pertama lewat server: ditolak selama masih ada admin aktif", async () => {
    const tolak = await buatAdminPertama({ username: "admin.dua", nama: "Admin Dua" });
    assert.ok(!tolak.ok && /Sudah ada admin/.test(tolak.pesan));
    await d.updateTable("pengguna").set({ aktif: false }).where("id", "=", admin.id).execute();
    const r = await buatAdminPertama({ username: "Admin.Dua", nama: "Admin Dua" });
    assert.ok(r.ok);
    const m = await coba("admin.dua", r.sandi);
    assert.ok(m.ok && m.wajibGantiSandi);
    await d.updateTable("pengguna").set({ aktif: true }).where("id", "=", admin.id).execute();
  });

  test("selain Admin ditolak, termasuk Sekretariat (keputusan 0011)", async () => {
    for (const nama of ["sekretariat", "operator.dkp", "koordinator.pbj", "sekretaris", "ketua", "bupati"]) {
      const u = await sesi(nama);
      await assert.rejects(dataPengguna(u), AksesDitolak);
      await assert.rejects(buatAkun(u, akun({ username: "x.dinkes" }), klien), AksesDitolak);
      await assert.rejects(aturAktif(u, u.id, false, klien), AksesDitolak);
      await assert.rejects(resetSandi(u, u.id, klien), AksesDitolak);
      await assert.rejects(resetSandi(u, await idDari("operator.dkp"), klien), AksesDitolak);
      await assert.rejects(ubahAkun(u, { id: u.id, nama: "Abc", nip: null, email: null, jabatan: null }, klien), AksesDitolak);
    }
  });

  test("daftar: akun per OPD dan akun Tim", async () => {
    const x = await dataPengguna(admin);
    assert.equal(x.perOpd.length, 14);
    assert.ok(x.perOpd.find((o) => o.id === dinkes)!.akun.some((a) => a.username === "operator.dinkes" && a.bisaDikelola && a.belumGantiSandi));
    assert.ok(x.tim.length > 0 && x.tim.every((a) => !a.dinas));
  });
});

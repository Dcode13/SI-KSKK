import "server-only";
import { catatAudit } from "@/core/audit";
import { AksesDitolak } from "@/core/auth/galat";
import { cakupanAktif, type PenggunaSesi } from "@/core/auth/peran";
import type { InfoKlien } from "@/core/auth/sesi";
import { db } from "@/core/db";
import { formatTanggal, hariIniWita } from "@/core/lib/tanggal";
import { dataPeriodeBerjalan } from "@/modules/master";
import { dataLangkahOpd } from "./data";
import * as repo from "./repository";
import type { InputKegiatan, InputPutusan, InputRincian } from "./schema";
import { bacaTemplat, type GalatTemplat, type RincianBaca } from "./templat";

// Rencana aksi OPD di atas kerangka Instrumen (keputusan 0003):
// - OPD menambah rincian tahapan (tidak dinilai) dan kegiatan khusus (dipantau setelah disahkan, tidak dinilai; keputusan 0004).
// - Sekretariat mengesahkan atau mengembalikan kegiatan khusus.

export type Hasil = { ok: true; pesan: string } | { ok: false; pesan: string };

export const PERAN_OPD = ["operator", "kepala_opd"] as const;
export const PERAN_SEKRETARIAT = ["sekretariat"] as const;
export const CATATAN_MIN = 10;

const BISA_DIUBAH = new Set(["draf", "dikembalikan"]);

/** Rincian menambah butir bukti; selama isian diproses Tim, butirnya tidak boleh bergeser. */
const PESAN_TERKUNCI = "Isian langkah ini sedang diproses Tim (diajukan/diperiksa/terverifikasi), jadi rinciannya tidak bisa diubah. Tarik kembali pengajuan dulu bila perlu.";

function pastikanOpd(u: PenggunaSesi, opdId: string) {
  if (!(PERAN_OPD as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
  if (!cakupanAktif(u).opdIds.includes(opdId)) throw new AksesDitolak();
}

function pastikanSekretariat(u: PenggunaSesi) {
  if (!(PERAN_SEKRETARIAT as readonly string[]).includes(u.peranAktif)) throw new AksesDitolak();
}

/** Batas kegiatan khusus harus masuk akal untuk tahun kerja (menangkap salah ketik tahun). */
export function batasDiLuarJangkauan(batas: string, tahun: number): string | null {
  if (batas < `${tahun - 1}-01-01` || batas > `${tahun + 1}-12-31`) return `Batas waktu harus antara 1 Jan ${tahun - 1} dan 31 Des ${tahun + 1}.`;
  return null;
}

// ---------- kegiatan khusus (OPD) ----------

export async function simpanKegiatan(u: PenggunaSesi, input: InputKegiatan, klien: InfoKlien): Promise<Hasil> {
  pastikanOpd(u, input.opdId);
  const periode = await dataPeriodeBerjalan();
  if (!periode) return { ok: false, pesan: "Tidak ada periode yang berjalan." };
  const salah = batasDiLuarJangkauan(input.batas, periode.tahun);
  if (salah) return { ok: false, pesan: salah };
  const isi = {
    dimensi_no: input.dimensiNo, kode: input.kode, langkah: input.langkah, variabel: input.variabel,
    sumber_bukti: input.sumberBukti, batas: input.batas, target_ketepatan: input.targetKetepatan,
  };

  return db().transaction().execute(async (tx) => {
    if (!input.id) {
      const id = await repo.tambahKegiatan(tx, { ...isi, periode_tahun: periode.tahun, opd_id: input.opdId, dibuat_oleh: u.id });
      await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kegiatan.tambah", entitas: "kegiatan_khusus", entitasId: id, ip: klien.ip, dataBaru: isi });
      return { ok: true, pesan: "Kegiatan khusus tersimpan sebagai draf. Ajukan ke Sekretariat agar disahkan dan dipantau." };
    }
    const k = await repo.kunciKegiatan(tx, input.id);
    if (!k || k.opd_id !== input.opdId || k.periode_tahun !== periode.tahun) return { ok: false, pesan: "Kegiatan tidak ditemukan." };
    if (!BISA_DIUBAH.has(k.status)) return { ok: false, pesan: "Kegiatan yang sudah diajukan atau disahkan tidak bisa diubah." };
    await repo.ubahKegiatan(tx, k.id, isi);
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kegiatan.ubah", entitas: "kegiatan_khusus", entitasId: k.id, ip: klien.ip, dataBaru: isi });
    return { ok: true, pesan: "Perubahan tersimpan." };
  });
}

async function ubahStatusOpd(u: PenggunaSesi, opdId: string, id: string, aksi: "ajukan" | "hapus", klien: InfoKlien): Promise<Hasil> {
  pastikanOpd(u, opdId);
  return db().transaction().execute(async (tx) => {
    const k = await repo.kunciKegiatan(tx, id);
    if (!k || k.opd_id !== opdId) return { ok: false, pesan: "Kegiatan tidak ditemukan." };
    if (!BISA_DIUBAH.has(k.status)) return { ok: false, pesan: "Kegiatan sudah diajukan atau disahkan." };
    if (aksi === "hapus") {
      await repo.hapusKegiatan(tx, k.id);
      await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kegiatan.hapus", entitas: "kegiatan_khusus", entitasId: k.id, ip: klien.ip, dataLama: { langkah: k.langkah } });
      return { ok: true, pesan: "Kegiatan dihapus." };
    }
    await repo.ajukanKegiatan(tx, k.id);
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "kegiatan.ajukan", entitas: "kegiatan_khusus", entitasId: k.id, ip: klien.ip });
    return { ok: true, pesan: "Diajukan ke Sekretariat untuk disahkan." };
  });
}

export const ajukanKegiatan = (u: PenggunaSesi, opdId: string, id: string, klien: InfoKlien) => ubahStatusOpd(u, opdId, id, "ajukan", klien);
export const hapusKegiatan = (u: PenggunaSesi, opdId: string, id: string, klien: InfoKlien) => ubahStatusOpd(u, opdId, id, "hapus", klien);

// ---------- kegiatan khusus (Sekretariat) ----------

/** Sahkan (batas dan target terkunci, mulai dipantau) atau kembalikan dengan catatan. */
export async function putuskanKegiatan(u: PenggunaSesi, input: InputPutusan, klien: InfoKlien): Promise<Hasil> {
  pastikanSekretariat(u);
  if (input.keputusan === "kembalikan" && (input.catatan?.length ?? 0) < CATATAN_MIN) {
    return { ok: false, pesan: `Tulis catatan pengembalian minimal ${CATATAN_MIN} karakter, supaya OPD tahu apa yang diperbaiki.` };
  }
  return db().transaction().execute(async (tx) => {
    const k = await repo.kunciKegiatan(tx, input.id);
    if (!k) return { ok: false, pesan: "Kegiatan tidak ditemukan." };
    if (k.status !== "diajukan") return { ok: false, pesan: "Kegiatan ini tidak sedang menunggu pengesahan." };
    const status = input.keputusan === "sahkan" ? "disahkan" : "dikembalikan";
    await repo.putuskanKegiatan(tx, k.id, { status, catatan: input.catatan, olehId: u.id });
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: `kegiatan.${input.keputusan}`, entitas: "kegiatan_khusus", entitasId: k.id, ip: klien.ip,
      dataBaru: { status, catatan: input.catatan },
    });
    return { ok: true, pesan: status === "disahkan" ? "Kegiatan disahkan dan mulai dipantau (tidak masuk nilai KSKK)." : "Kegiatan dikembalikan ke OPD." };
  });
}

// ---------- rincian tahapan (OPD, tidak dinilai) ----------

export async function tambahRincian(u: PenggunaSesi, input: InputRincian, klien: InfoKlien): Promise<Hasil> {
  pastikanOpd(u, input.opdId);
  const data = await dataLangkahOpd([input.opdId], hariIniWita());
  if (!data) return { ok: false, pesan: "Tidak ada periode yang berjalan." };
  const l = data.perOpd.get(input.opdId)!.langkah.find((x) => x.kunci === input.langkahId && x.sumber === "instrumen");
  if (!l) return { ok: false, pesan: "Rincian hanya bisa ditambahkan pada langkah Instrumen yang berlaku bagi OPD Anda." };
  const batas = l.kejadian.length === 1 ? l.kejadian[0]!.batas : null;
  if (input.tanggal && batas && input.tanggal > batas) {
    return { ok: false, pesan: `Tanggal rincian tidak boleh melewati batas Instrumen (${formatTanggal(batas)}).` };
  }
  return db().transaction().execute(async (tx) => {
    if (await repo.isianTerkunci(tx, data.periode.tahun, input.opdId, l.kunci)) return { ok: false, pesan: PESAN_TERKUNCI };
    const isi = { kode: input.kode, uraian: input.uraian, variabel: input.variabel, sumber_bukti: input.sumberBukti, tanggal: input.tanggal, target_ketepatan: input.target };
    await repo.tambahRincian(tx, { ...isi, periode_tahun: data.periode.tahun, opd_id: input.opdId, langkah_id: l.kunci, dibuat_oleh: u.id });
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "rincian.tambah", entitas: "katalog_langkah", entitasId: l.kunci, ip: klien.ip, dataBaru: isi });
    return { ok: true as const, pesan: input.sumberBukti ? "Rincian ditambahkan; sumber buktinya menjadi butir unggahan tambahan di langkah ini." : "Rincian ditambahkan." };
  });
}

export async function hapusRincian(u: PenggunaSesi, opdId: string, id: string, klien: InfoKlien): Promise<Hasil> {
  pastikanOpd(u, opdId);
  return db().transaction().execute(async (tx) => {
    const r = await repo.ambilRincian(tx, id, opdId);
    if (!r) return { ok: false, pesan: "Rincian tidak ditemukan." };
    if (await repo.isianTerkunci(tx, r.periode_tahun, opdId, r.langkah_id)) return { ok: false, pesan: PESAN_TERKUNCI };
    if (!(await repo.hapusRincian(tx, id, opdId))) return { ok: false, pesan: "Rincian tidak ditemukan." };
    await catatAudit(tx, { penggunaId: u.id, peran: u.peranAktif, aksi: "rincian.hapus", entitas: "rincian_tahapan", entitasId: id, ip: klien.ip });
    return { ok: true, pesan: "Rincian dihapus." };
  });
}

// ---------- templat Excel ----------

const potongTeks = (s: string | null, n: number) => (s ? s.slice(0, n) : null);
const keIsiRincian = (r: RincianBaca): repo.IsiRincian => ({
  kode: potongTeks(r.kode, 20), uraian: r.uraian, variabel: potongTeks(r.variabel, 500), sumber_bukti: potongTeks(r.sumberBukti, 500),
  tanggal: r.tanggal, target_ketepatan: potongTeks(r.target, 500),
});

export type HasilImpor = { ok: true; pesan: string } | { ok: false; pesan: string; galat: GalatTemplat[] };

/**
 * Unggah kembali templat Excel (keputusan 0003). Semua-atau-tidak-sama-sekali: bila ada satu
 * kesalahan, tidak ada yang disimpan. Rincian langkah yang ada di berkas diganti isi berkas;
 * kegiatan khusus draf/dikembalikan diperbarui lewat ID, baris tanpa ID menjadi draf baru,
 * kegiatan yang sudah diajukan/disahkan tidak diubah.
 */
export async function imporTemplat(u: PenggunaSesi, opdId: string, isi: Uint8Array, klien: InfoKlien): Promise<HasilImpor> {
  pastikanOpd(u, opdId);
  const data = await dataLangkahOpd([opdId], hariIniWita());
  if (!data) return { ok: false, pesan: "Tidak ada periode yang berjalan.", galat: [] };
  const { periode } = data;
  const b = await bacaTemplat(isi);
  // Templat milik OPD lain atau tahun lain ditolak lebih dulu: langkah "semua OPD" ber-ID sama,
  // jadi tanpa pemeriksaan ini rencana OPD lain bisa menimpa rencana OPD pengunggah.
  const opdNama = u.semuaPeran.find((c) => c.opdId === opdId)?.opdNama ?? "perangkat daerah Anda";
  const asing = b.pemilik.find((p) => (p.opdId ? p.opdId !== opdId : p.opdNama.toLowerCase() !== opdNama.toLowerCase()));
  if (asing) return { ok: false, pesan: `Templat ini milik ${asing.opdNama}, bukan ${opdNama}. Tidak ada yang disimpan. Unduh templat ${opdNama} dari halaman ini, lalu isi dan unggah berkas itu.`, galat: [] };
  const lain = b.pemilik.find((p) => p.tahun !== periode.tahun);
  if (lain) return { ok: false, pesan: `Templat ini untuk tahun kerja ${lain.tahun}, sedangkan periode berjalan ${periode.tahun}. Tidak ada yang disimpan. Unduh templat terbaru.`, galat: [] };
  const galat = [...b.galat];

  const langkah = new Map(data.perOpd.get(opdId)!.langkah.filter((l) => l.sumber === "instrumen").map((l) => [l.kunci, l]));
  const tidakBerlaku = new Set(data.perOpd.get(opdId)!.tidakBerlaku.map((l) => l.kunci));
  for (const id of b.langkahTerbaca) {
    if (!langkah.has(id) && !tidakBerlaku.has(id)) galat.push({ pesan: "Berkas berisi langkah yang bukan kewajiban OPD ini pada periode berjalan. Unduh templat terbaru." });
  }
  // Baris INSTRUMEN yang terhapus membuat rincian di bawahnya pindah ke langkah sebelumnya: tolak.
  for (const l of langkah.values()) {
    if (b.dimensiTerbaca.includes(l.dimensiNo) && !b.langkahTerbaca.includes(l.kunci)) {
      galat.push({ lembar: `D${l.dimensiNo}`, pesan: `Baris INSTRUMEN no. ${l.kode ?? "–"} "${l.langkah}" tidak ditemukan. Jangan menghapus baris abu-abu; unduh templat baru bila perlu.` });
    }
  }
  // Rincian langkah yang isiannya sedang diproses Tim tidak boleh berubah (butir bukti tidak boleh bergeser).
  const lamaRincian = await repo.rincianOpd(db(), periode.tahun, [opdId]);
  const sidik = (xs: readonly { kode: string | null; uraian: string; variabel: string | null; sumber_bukti: string | null; tanggal: string | null; target_ketepatan: string | null }[]) =>
    JSON.stringify(xs.map((x) => [x.kode, x.uraian, x.variabel, x.sumber_bukti, x.tanggal, x.target_ketepatan]));
  for (const id of b.langkahTerbaca) {
    const l = langkah.get(id);
    if (!l) continue;
    const baru = b.rincian.filter((r) => r.langkahId === id).map(keIsiRincian);
    const lama = lamaRincian.filter((r) => r.langkah_id === id);
    if (sidik(baru) !== sidik(lama) && (await repo.isianTerkunci(db(), periode.tahun, opdId, id))) {
      galat.push({ lembar: `D${l.dimensiNo}`, pesan: `Rincian langkah no. ${l.kode ?? "–"} "${l.langkah}" tidak bisa diubah: isiannya sedang diproses Tim. Tarik kembali pengajuan dulu, atau biarkan rinciannya seperti semula.` });
    }
  }
  for (const r of b.rincian) {
    const l = langkah.get(r.langkahId);
    const batas = l && l.kejadian.length === 1 ? l.kejadian[0]!.batas : null;
    if (r.tanggal && batas && r.tanggal > batas) galat.push({ lembar: r.lembar, baris: r.baris, pesan: `Rencana tanggal ${formatTanggal(r.tanggal)} melewati batas Instrumen ${formatTanggal(batas)}.` });
  }

  const lama = new Map((await repo.kegiatanOpd(db(), periode.tahun, [opdId])).map((k) => [k.id, k]));
  let dilewati = 0;
  const kegiatanSah: (typeof b.kegiatan[number] & { batas: string })[] = [];
  for (const k of b.kegiatan) {
    const di = { lembar: k.lembar, baris: k.baris };
    if (k.id) {
      const ada = lama.get(k.id);
      if (!ada) { galat.push({ ...di, pesan: "ID sistem kegiatan tidak dikenal. Kosongkan kolom I untuk kegiatan baru." }); continue; }
      if (!BISA_DIUBAH.has(ada.status)) { dilewati++; continue; }
    }
    if (k.langkah.length < 5) galat.push({ ...di, pesan: "Nama kegiatan khusus minimal 5 karakter." });
    if (k.target.length < 3) galat.push({ ...di, pesan: "Target ketepatan kegiatan khusus wajib diisi." });
    if (!k.batas) { galat.push({ ...di, pesan: "Batas waktu kegiatan khusus wajib diisi." }); continue; }
    const luar = batasDiLuarJangkauan(k.batas, periode.tahun);
    if (luar) { galat.push({ ...di, pesan: luar }); continue; }
    kegiatanSah.push({ ...k, batas: k.batas });
  }
  if (galat.length) return { ok: false, pesan: `Tidak ada yang disimpan: ${galat.length} kesalahan perlu diperbaiki di berkas.`, galat: galat.slice(0, 30) };

  const potong = (s: string | null, n: number) => (s ? s.slice(0, n) : null);
  let baru = 0;
  let diubah = 0;
  await db().transaction().execute(async (tx) => {
    for (const id of b.langkahTerbaca) {
      if (!langkah.has(id)) continue;
      await repo.gantiRincian(tx, { periode_tahun: periode.tahun, opd_id: opdId, langkah_id: id, dibuat_oleh: u.id }, b.rincian.filter((r) => r.langkahId === id).map(keIsiRincian));
    }
    for (const k of kegiatanSah) {
      const isiK = {
        dimensi_no: k.dimensiNo, kode: potong(k.kode, 20), langkah: k.langkah.slice(0, 300), variabel: potong(k.variabel, 500),
        sumber_bukti: potong(k.sumberBukti, 500), batas: k.batas, target_ketepatan: k.target.slice(0, 500),
      };
      if (k.id) { await repo.ubahKegiatan(tx, k.id, isiK); diubah++; }
      else { await repo.tambahKegiatan(tx, { ...isiK, periode_tahun: periode.tahun, opd_id: opdId, dibuat_oleh: u.id }); baru++; }
    }
    await catatAudit(tx, {
      penggunaId: u.id, peran: u.peranAktif, aksi: "rencana.impor-templat", entitas: "opd", entitasId: opdId, ip: klien.ip,
      dataBaru: { langkah: b.langkahTerbaca.length, rincian: b.rincian.length, kegiatanBaru: baru, kegiatanDiubah: diubah, dilewati },
    });
  });
  const bagian = [`${b.rincian.length} rincian tahapan pada ${b.langkahTerbaca.length} langkah Instrumen`, `${baru} kegiatan khusus baru (draf)`, `${diubah} kegiatan diperbarui`];
  if (dilewati) bagian.push(`${dilewati} kegiatan dilewati karena sudah diajukan/disahkan`);
  return { ok: true, pesan: `Tersimpan: ${bagian.join(", ")}.${baru ? " Ajukan kegiatan baru ke Sekretariat dari bagian Kegiatan khusus OPD." : ""}` };
}

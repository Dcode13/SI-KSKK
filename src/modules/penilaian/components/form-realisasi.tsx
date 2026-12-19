"use client";

import { useActionState, useRef, useState } from "react";
import type { StatusForm } from "@/core/lib/form";
import { formatTanggal } from "@/core/lib/tanggal";
import { Button } from "@/core/ui";
import { hapusBuktiAction, simpanIsianAction, tarikPengajuanAction, unggahBuktiAction } from "../actions";
import type { RealisasiTampil } from "../queries";
import { skorKecepatan, uraianSelisih } from "../rumus";
import { bisaDiubahOpd, bisaDitarik, LABEL_STATUS } from "../status";

const UKURAN_MAKS = 10 * 1024 * 1024;
const TERIMA = ".pdf,.png,.jpg,.jpeg,.docx,.xlsx,application/pdf,image/png,image/jpeg";
const ukuran = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

const WARNA_STATUS: Record<string, string> = {
  belum: "bg-[#edf2f7] text-redup",
  draf: "bg-[#fef3c7] text-waspada",
  diajukan: "bg-info-1 text-info",
  diperiksa: "bg-ungu-1 text-ungu",
  dikembalikan: "bg-bahaya-1 text-bahaya",
  terverifikasi: "bg-sukses-1 text-sukses",
};
const AKSI: Record<string, string> = {
  "simpan-draf": "Menyimpan draf", ajukan: "Mengajukan", tarik: "Menarik pengajuan",
  "unggah-bukti": "Mengunggah bukti", "hapus-bukti": "Melepas bukti",
  teruskan: "Memeriksa dan meneruskan ke Sekretaris", kembalikan: "Mengembalikan untuk diperbaiki",
  tetapkan: "Menetapkan nilai", "kembalikan-sekretariat": "Memeriksa ulang",
};

interface Kunci {
  opdId: string;
  langkahId: string;
  kejadian: number;
}

function Pesan({ s }: { s: StatusForm }) {
  if (!s?.pesan) return null;
  return <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>;
}

function Tersembunyi({ k }: { k: Kunci }) {
  return (
    <>
      <input type="hidden" name="opdId" value={k.opdId} />
      <input type="hidden" name="langkahId" value={k.langkahId} />
      <input type="hidden" name="kejadian" value={k.kejadian} />
    </>
  );
}

export function ButirBukti({ k, no, nama, bukti, bisaUbah }: { k: Kunci; no: number; nama: string; bukti: RealisasiTampil["bukti"][number] | undefined; bisaUbah: boolean }) {
  const [sUnggah, unggah, mengunggah] = useActionState(unggahBuktiAction, undefined);
  const [sLepas, lepas, melepas] = useActionState(hapusBuktiAction, undefined);
  const [galat, setGalat] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const id = `bukti-${k.langkahId}-${k.kejadian}-${no}`;

  return (
    <li className={`rounded-lg border px-2.5 py-2 text-sm ${bukti ? "border-[#9fd8b4] bg-[#f6fdf8]" : bisaUbah ? "border-2 border-dashed border-[#f0b866] bg-[#fff8ec]" : "border-dashed border-[#a6b8cb] bg-panel"}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className={`grid size-6 flex-none place-items-center rounded-full text-[12px] font-bold ${bukti ? "bg-sukses text-white" : bisaUbah ? "bg-[#f0b866] text-white" : "bg-[#edf2f7] text-redup"}`}>{bukti ? "✓" : no}</span>
        <span className="min-w-0 flex-1">
          <b className="block">{nama}</b>
          {bukti ? (
            <a href={`/api/berkas/${bukti.berkasId}`} target="_blank" rel="noopener" className="break-all text-[13px] text-navy-7 underline">
              {bukti.nama} · {ukuran(bukti.ukuran)}
            </a>
          ) : (
            <span className={`text-[13px] ${bisaUbah ? "font-semibold text-waspada" : "text-redup"}`}>Belum diunggah{bisaUbah ? ": klik Unggah bukti, lalu pilih berkas" : ""}</span>
          )}
        </span>
        {bisaUbah && (
          <span className="flex flex-wrap items-center gap-1.5">
            <form ref={form} action={unggah}>
              <Tersembunyi k={k} />
              <input type="hidden" name="slot" value={no} />
              <label
                htmlFor={id}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-md font-semibold focus-within:ring-2 focus-within:ring-navy-7 ${
                  bukti ? "min-h-9 border border-garis-kuat bg-panel px-3 text-[13px] hover:bg-[#f1f5f8]" : "min-h-11 bg-navy px-4 text-sm text-white shadow-sm hover:bg-[#254c70]"
                } ${mengunggah ? "pointer-events-none opacity-50" : ""}`}
              >
                {!bukti && !mengunggah && (
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                  </svg>
                )}
                {mengunggah ? "Mengunggah…" : bukti ? "Ganti" : "Unggah bukti"}
              </label>
              <input
                id={id}
                name="berkas"
                type="file"
                accept={TERIMA}
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setGalat(null);
                  if (!f) return;
                  if (f.size > UKURAN_MAKS) {
                    setGalat("Ukuran berkas maksimal 10 MB.");
                    e.target.value = "";
                    return;
                  }
                  form.current?.requestSubmit();
                }}
              />
            </form>
            {bukti && (
              <form action={lepas}>
                <Tersembunyi k={k} />
                <input type="hidden" name="slot" value={no} />
                <Button type="submit" size="kecil" variant="hantu" disabled={melepas}>{melepas ? "…" : "Lepas"}</Button>
              </form>
            )}
          </span>
        )}
      </div>
      {galat && <p role="alert" className="mt-1 text-[13px] font-semibold text-bahaya">{galat}</p>}
      {!galat && <Pesan s={sUnggah?.berhasil ? undefined : sUnggah} />}
      <Pesan s={sLepas?.berhasil ? undefined : sLepas} />
    </li>
  );
}

function JudulLangkah({ no, judul, selesai }: { no: number; judul: string; selesai: boolean }) {
  return (
    <p className="flex items-center gap-2.5 text-[15px] font-bold text-judul">
      <span className={`grid size-7 flex-none place-items-center rounded-full text-[13px] font-extrabold ${selesai ? "bg-sukses text-white" : "bg-[#e6edf5] text-navy-7"}`}>
        {selesai ? "✓" : no}
      </span>
      {judul}
    </p>
  );
}

export function FormRealisasi({
  opdId,
  langkahId,
  kejadian,
  batas,
  butir,
  isian,
  hariIni,
}: {
  opdId: string;
  langkahId: string;
  kejadian: number;
  batas: string | null;
  butir: string[];
  isian: RealisasiTampil | null;
  hariIni: string;
}) {
  const k = { opdId, langkahId, kejadian };
  const status = isian?.status ?? null;
  const bisaUbah = bisaDiubahOpd(status);
  const [s, simpan, menyimpan] = useActionState(simpanIsianAction, undefined);
  const [sTarik, tarik, menarik] = useActionState(tarikPengajuanAction, undefined);
  const [tgl, setTgl] = useState(isian?.tglRealisasi ?? "");
  const daftarButir = butir.length ? butir : ["Bukti dokumen"];
  const terunggah = isian?.bukti.length ?? 0;
  const kec = tgl ? skorKecepatan(batas, tgl) : null;

  const tepat = kec ? (kec.skor === 100 ? "Tepat waktu" : kec.skor === 50 ? "Sedikit terlambat" : "Terlambat") : null;
  const kurang = [terunggah === 0 && "unggah minimal satu dokumen (langkah 1)", !tgl && "isi tanggal kegiatan selesai (langkah 2)"].filter(Boolean);

  return (
    <div className="mt-4 border-t border-garis pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-md px-2 py-0.5 text-[12px] font-bold ${WARNA_STATUS[status ?? "belum"]}`}>{LABEL_STATUS[status ?? "belum"]}</span>
        {isian?.diajukanPada && status !== "draf" && (
          <span className="text-[12px] text-redup">Dikirim {isian.diajukanPada}{isian.diajukanOleh ? ` oleh ${isian.diajukanOleh}` : ""}</span>
        )}
      </div>

      {isian?.hasil && (
        <div className="mt-3 rounded-xl border border-[#9fd8b4] bg-[#f6fdf8] p-4">
          <p className="text-sm font-bold text-sukses">✓ Terverifikasi: nilai sudah ditetapkan Sekretaris Tim</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
            <span className="rounded-lg bg-panel px-2 py-2"><span className="block text-[12px] text-redup">Kecepatan</span><b className="text-lg">{isian.hasil.kecepatan ?? "–"}</b></span>
            <span className="rounded-lg bg-panel px-2 py-2"><span className="block text-[12px] text-redup">Ketepatan</span><b className="text-lg">{isian.hasil.ketepatan ?? "–"}</b></span>
            <span className="rounded-lg bg-panel px-2 py-2"><span className="block text-[12px] text-redup">Nilai langkah</span><b className="text-lg text-judul">{isian.hasil.nilai ?? "–"}</b></span>
          </div>
          {!isian.hasil.dinilai && <p className="mt-2 text-[12px] text-redup">Kegiatan khusus OPD: pemantauan, tidak masuk nilai KSKK.</p>}
        </div>
      )}

      {status === "dikembalikan" && isian?.catatanKembali && (
        <div role="note" className="mt-3 rounded-[10px] border border-[#f3c2c2] bg-bahaya-1 px-4 py-2.5 text-sm">
          <b className="text-bahaya">Dikembalikan Sekretariat untuk diperbaiki:</b> <span className="whitespace-pre-line">{isian.catatanKembali}</span>
          <span className="mt-1 block text-[12px] text-redup">Perbaiki dokumen atau tanggal, lalu kirim lagi.</span>
        </div>
      )}

      <ol className="mt-3 space-y-3">
        {/* 1. Dokumen */}
        <li className="rounded-xl border border-garis bg-panel p-4">
          <JudulLangkah no={1} judul="Unggah dokumen bukti" selesai={terunggah > 0} />
          <div className="mt-2 flex items-center gap-3">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#edf2f7]">
              <span className="block h-full rounded-full bg-sukses transition-all" style={{ width: `${Math.round((terunggah / daftarButir.length) * 100)}%` }} />
            </span>
            <span className="text-[13px] font-semibold"><b>{terunggah}</b> dari {daftarButir.length} dokumen</span>
          </div>
          <ul className="mt-3 grid gap-1.5">
            {daftarButir.map((b, i) => (
              <ButirBukti key={i} k={k} no={i + 1} nama={b} bukti={isian?.bukti.find((x) => x.slot === i + 1)} bisaUbah={bisaUbah} />
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-redup">Boleh PDF, foto (JPG/PNG), Word, atau Excel. Maksimal 10 MB per berkas. Berkas langsung tersimpan begitu dipilih.</p>
        </li>

        {/* 2. Tanggal */}
        <li className="rounded-xl border border-garis bg-panel p-4">
          <JudulLangkah no={2} judul="Tanggal kegiatan selesai" selesai={Boolean(tgl)} />
          <form action={simpan} className="mt-2 space-y-3" id={`isian-${langkahId}-${kejadian}`}>
            <Tersembunyi k={k} />
            <div className="flex flex-wrap items-center gap-3">
              <input
                id={`tgl-${langkahId}-${kejadian}`}
                aria-label="Tanggal kegiatan selesai"
                name="tglRealisasi"
                type="date"
                max={hariIni}
                value={tgl}
                onChange={(e) => setTgl(e.target.value)}
                disabled={!bisaUbah}
                className="min-h-11 rounded-md border border-garis-kuat bg-panel px-3 text-sm disabled:bg-cekung disabled:text-redup"
              />
              <span className="text-[13px]">
                {kec ? (
                  <b className={kec.skor === 100 ? "text-sukses" : kec.skor === 50 ? "text-waspada" : "text-bahaya"}>
                    {kec.skor === 100 ? "✓ " : ""}{tepat} · {uraianSelisih(kec.selisih)}
                  </b>
                ) : batas ? (
                  <span className="text-redup">Batas waktu: <b className="text-tinta">{formatTanggal(batas)}</b></span>
                ) : (
                  <span className="text-redup">Batas waktu belum bisa dihitung.</span>
                )}
              </span>
            </div>
            <details className="text-sm" open={Boolean(isian?.tautan || isian?.keterangan)}>
              <summary className="cursor-pointer text-[13px] font-semibold text-navy-7">Tambahkan tautan atau keterangan (tidak wajib)</summary>
              <div className="mt-2 grid gap-2">
                <input aria-label="Tautan bukti tambahan" name="tautan" type="url" placeholder="Tautan (mis. https://…)" defaultValue={isian?.tautan ?? ""} disabled={!bisaUbah} className="min-h-10 w-full rounded-md border border-garis-kuat bg-panel px-2 text-sm disabled:bg-cekung" />
                <textarea aria-label="Keterangan" name="keterangan" rows={2} placeholder="Keterangan atau tindak lanjut" defaultValue={isian?.keterangan ?? ""} disabled={!bisaUbah} className="w-full rounded-md border border-garis-kuat bg-panel px-2 py-1.5 text-sm disabled:bg-cekung" />
              </div>
            </details>
          </form>
        </li>

        {/* 3. Kirim */}
        <li className="rounded-xl border border-garis bg-panel p-4">
          <JudulLangkah no={3} judul="Kirim ke Sekretariat" selesai={Boolean(status && status !== "draf" && status !== "dikembalikan")} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {bisaUbah ? (
              <>
                <Button type="submit" form={`isian-${langkahId}-${kejadian}`} name="intent" value="ajukan" variant="utama" disabled={menyimpan || kurang.length > 0}>
                  {menyimpan ? "Mengirim…" : terunggah === 0 ? "Unggah dokumen dulu ↑" : !tgl ? "Isi tanggal selesai dulu ↑" : "Kirim ke Sekretariat"}
                </Button>
                <Button type="submit" form={`isian-${langkahId}-${kejadian}`} name="intent" value="simpan" disabled={menyimpan}>Simpan dulu, kirim nanti</Button>
              </>
            ) : bisaDitarik(status) ? (
              <form action={tarik}>
                <Tersembunyi k={k} />
                <Button type="submit" disabled={menarik}>{menarik ? "Menarik…" : "Batalkan pengiriman"}</Button>
              </form>
            ) : null}
            <Pesan s={s} />
            <Pesan s={sTarik} />
          </div>
          {bisaUbah && kurang.length > 0 && <p className="mt-2 text-[13px] font-semibold text-waspada">Sebelum mengirim: {kurang.join(" dan ")}.</p>}
          {bisaDitarik(status) && <p className="mt-2 text-[13px] text-redup">Sudah terkirim dan menunggu diperiksa. Selama belum diperiksa, pengiriman masih bisa dibatalkan.</p>}
          {!bisaUbah && !bisaDitarik(status) && <p className="mt-2 text-[13px] text-redup">Sedang diproses Tim Pengendali, isian terkunci.</p>}
        </li>
      </ol>

      {isian && isian.riwayat.length > 0 && (
        <details className="mt-3 text-[12px] text-redup">
          <summary className="cursor-pointer font-semibold">Riwayat ({isian.riwayat.length})</summary>
          <ul className="mt-1 space-y-0.5">
            {isian.riwayat.map((h, i) => (
              <li key={i}>{h.waktu} · {h.nama ?? "Sistem"}: {AKSI[h.aksi] ?? h.aksi}{h.catatan ? ` (${h.catatan})` : ""}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

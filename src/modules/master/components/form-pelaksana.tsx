"use client";

import { useActionState, useMemo, useState } from "react";
import type { PelaksanaLangkah } from "@/core/db";
import { Button } from "@/core/ui";
import { aturPelaksanaAction } from "../actions";
import { DAFTAR_PELAKSANA, LABEL_PELAKSANA } from "../pelaksana";

interface Baris {
  id: string;
  subbab_id: string;
  no_asli: string | null;
  langkah: string;
  variabel: string | null;
  pelaksana: PelaksanaLangkah;
  opd: string[];
  usulan: { pelaksana: PelaksanaLangkah; opd: string[]; dasar: string; catatan: string | null; opdTidakDitemukan: boolean } | null;
}
interface Opd {
  id: string;
  nama: string;
  singkatan: string | null;
}
type Nilai = { pelaksana: PelaksanaLangkah; opd: string[] };

const pilihKelas = "min-h-9 rounded-md border border-garis-kuat bg-panel px-2 text-sm";

function PilihOpd({ opd, terpilih, ubah, label }: { opd: Opd[]; terpilih: string[]; ubah: (ids: string[]) => void; label: string }) {
  const nama = opd.filter((o) => terpilih.includes(o.id)).map((o) => o.singkatan ?? o.nama);
  return (
    <details className="mt-1.5 rounded-md border border-garis bg-cekung text-[13px]">
      <summary className={`cursor-pointer px-2 py-1.5 ${terpilih.length ? "text-tinta" : "font-bold text-bahaya"}`}>
        {terpilih.length ? nama.join(", ") : "Pilih OPD pelaksana"}
      </summary>
      <fieldset className="grid gap-1 px-2 pb-2 sm:grid-cols-2">
        <legend className="sr-only">{label}</legend>
        {opd.map((o) => (
          <label key={o.id} className="flex items-center gap-2 py-0.5">
            <input
              type="checkbox"
              checked={terpilih.includes(o.id)}
              onChange={(e) => ubah(e.target.checked ? [...terpilih, o.id] : terpilih.filter((x) => x !== o.id))}
            />
            {o.nama}
          </label>
        ))}
      </fieldset>
    </details>
  );
}

export function FormPelaksana({
  versiId,
  dimensiNo,
  subbab,
  langkah,
  opd,
  bolehUbah,
}: {
  versiId: string;
  dimensiNo: number;
  subbab: { id: string; kode: string | null; judul: string }[];
  langkah: Baris[];
  opd: Opd[];
  bolehUbah: boolean;
}) {
  const awal = useMemo(() => Object.fromEntries(langkah.map((l) => [l.id, { pelaksana: l.pelaksana, opd: l.opd }])) as Record<string, Nilai>, [langkah]);
  const [nilai, setNilai] = useState(awal);
  const [status, kirim, sedang] = useActionState(aturPelaksanaAction, undefined);

  const atur = (id: string, n: Partial<Nilai>) => setNilai((s) => ({ ...s, [id]: { ...s[id]!, ...n } }));
  const aturBagian = (sbId: string, n: Partial<Nilai>) =>
    setNilai((s) => {
      const baru = { ...s };
      for (const l of langkah) if (l.subbab_id === sbId) baru[l.id] = { ...baru[l.id]!, ...n };
      return baru;
    });

  const berubah = langkah.filter((l) => {
    const a = awal[l.id]!, b = nilai[l.id]!;
    return a.pelaksana !== b.pelaksana || [...a.opd].sort().join() !== [...b.opd].sort().join();
  }).length;
  const sama = (a: Nilai, b: { pelaksana: PelaksanaLangkah; opd: string[] }) => a.pelaksana === b.pelaksana && [...a.opd].sort().join() === [...b.opd].sort().join();
  const bisaDiusulkan = langkah.filter((l) => l.usulan && nilai[l.id]!.pelaksana === "belum_ditentukan" && !(l.usulan.pelaksana === "opd_tertentu" && l.usulan.opdTidakDitemukan));
  const terapkanUsulan = () =>
    setNilai((st) => {
      const baru = { ...st };
      for (const l of bisaDiusulkan) baru[l.id] = { pelaksana: l.usulan!.pelaksana, opd: l.usulan!.opd };
      return baru;
    });
  const kurangOpd = langkah.filter((l) => nilai[l.id]!.pelaksana === "opd_tertentu" && nilai[l.id]!.opd.length === 0).length;
  const data = JSON.stringify(langkah.map((l) => ({ id: l.id, ...nilai[l.id]! })));

  const tombol = bolehUbah && (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={terapkanUsulan} disabled={bisaDiusulkan.length === 0} title="Hanya mengisi langkah yang masih Belum ditentukan">
        {bisaDiusulkan.length ? `Terapkan usulan Pedoman (${bisaDiusulkan.length} langkah)` : "Usulan sudah diterapkan"}
      </Button>
      <Button type="submit" variant="utama" disabled={sedang || berubah === 0 || kurangOpd > 0}>
        {sedang ? "Menyimpan…" : berubah ? `Simpan ${berubah} perubahan` : "Tidak ada perubahan"}
      </Button>
      {kurangOpd > 0 && <span className="text-[13px] font-bold text-bahaya">{kurangOpd} langkah &quot;OPD tertentu&quot; belum dipilih OPD-nya.</span>}
      {status?.pesan && (
        <span role={status.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${status.berhasil ? "text-sukses" : "text-bahaya"}`}>{status.pesan}</span>
      )}
    </div>
  );

  return (
    <form action={kirim} className="space-y-3">
      <input type="hidden" name="versiId" value={versiId} />
      <input type="hidden" name="dimensiNo" value={dimensiNo} />
      <input type="hidden" name="baris" value={data} />
      {tombol}
      <div className="rounded-xl border border-garis bg-panel p-2 shadow-panel">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-garis bg-cekung text-left text-[13px] text-redup">
                <th className="px-3 py-2.5 font-semibold">No</th>
                <th className="px-3 py-2.5 font-semibold">Langkah KSKK</th>
                <th className="w-[22rem] px-3 py-2.5 font-semibold">Pelaksana</th>
              </tr>
            </thead>
            <tbody>
              {subbab.map((s) => {
                const isi = langkah.filter((l) => l.subbab_id === s.id);
                if (!isi.length) return null;
                const bersama = isi.every((l) => nilai[l.id]!.pelaksana === nilai[isi[0]!.id]!.pelaksana) ? nilai[isi[0]!.id]!.pelaksana : "";
                return [
                  <tr key={s.id} className="bg-[#f0f4f8] align-top">
                    <td colSpan={2} className="px-3 py-2 text-[13px] font-bold text-judul">{s.kode ? `${s.kode}. ` : ""}{s.judul}</td>
                    <td className="px-3 py-2">
                      {bolehUbah && (
                        <label className="flex items-center gap-2 text-[12px] text-redup">
                          Atur semua
                          <select
                            className={pilihKelas}
                            value={bersama}
                            onChange={(e) => e.target.value && aturBagian(s.id, { pelaksana: e.target.value as PelaksanaLangkah })}
                          >
                            {!bersama && <option value="">(campuran)</option>}
                            {DAFTAR_PELAKSANA.map((p) => <option key={p} value={p}>{LABEL_PELAKSANA[p]}</option>)}
                          </select>
                        </label>
                      )}
                      {bolehUbah && bersama === "opd_tertentu" && (
                        <PilihOpd opd={opd} terpilih={nilai[isi[0]!.id]!.opd} ubah={(ids) => aturBagian(s.id, { opd: ids })} label={`OPD untuk semua langkah ${s.judul}`} />
                      )}
                    </td>
                  </tr>,
                  ...isi.map((l) => {
                    const n = nilai[l.id]!;
                    const ubah = n.pelaksana !== awal[l.id]!.pelaksana || [...n.opd].sort().join() !== [...awal[l.id]!.opd].sort().join();
                    return (
                      <tr key={l.id} className={`border-b border-[#f0f3f6] align-top last:border-0 ${ubah ? "bg-[#fff6ea]" : ""}`}>
                        <td className="px-3 py-2.5 text-redup">{l.no_asli ?? "–"}</td>
                        <td className="px-3 py-2.5">
                          <b>{l.langkah}</b>
                          {l.variabel && <div className="mt-0.5 line-clamp-2 whitespace-pre-line text-[12px] text-redup">{l.variabel}</div>}
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            aria-label={`Pelaksana ${l.langkah}`}
                            className={`${pilihKelas} w-full ${n.pelaksana === "belum_ditentukan" ? "text-bahaya" : ""}`}
                            value={n.pelaksana}
                            disabled={!bolehUbah}
                            onChange={(e) => atur(l.id, { pelaksana: e.target.value as PelaksanaLangkah })}
                          >
                            {DAFTAR_PELAKSANA.map((p) => <option key={p} value={p}>{LABEL_PELAKSANA[p]}</option>)}
                          </select>
                          {l.usulan && (
                            <div className="mt-1.5 text-[12px] leading-snug text-redup">
                              <span className={sama(n, l.usulan) ? "text-sukses" : ""}>
                                {sama(n, l.usulan) ? "✓ Sesuai usulan" : "Usulan"}: <b>{LABEL_PELAKSANA[l.usulan.pelaksana]}</b>
                                {l.usulan.opd.length > 0 && ` (${opd.filter((o) => l.usulan!.opd.includes(o.id)).map((o) => o.singkatan ?? o.nama).join(", ")})`}
                              </span>
                              {bolehUbah && !sama(n, l.usulan) && !l.usulan.opdTidakDitemukan && (
                                <button type="button" className="ml-2 font-bold text-navy-7 underline" onClick={() => atur(l.id, { pelaksana: l.usulan!.pelaksana, opd: l.usulan!.opd })}>Pakai</button>
                              )}
                              <span className="block">{l.usulan.dasar}</span>
                              {l.usulan.catatan && <span className="block italic">{l.usulan.catatan}</span>}
                              {l.usulan.opdTidakDitemukan && <span className="block font-bold text-bahaya">OPD usulan tidak ada di master OPD; pilih manual.</span>}
                            </div>
                          )}
                          {n.pelaksana === "opd_tertentu" && (
                            bolehUbah
                              ? <PilihOpd opd={opd} terpilih={n.opd} ubah={(ids) => atur(l.id, { opd: ids })} label={`OPD untuk ${l.langkah}`} />
                              : <p className="mt-1 text-[13px]">{opd.filter((o) => n.opd.includes(o.id)).map((o) => o.singkatan ?? o.nama).join(", ")}</p>
                          )}
                        </td>
                      </tr>
                    );
                  }),
                ];
              })}
            </tbody>
          </table>
        </div>
      </div>
      {tombol}
    </form>
  );
}

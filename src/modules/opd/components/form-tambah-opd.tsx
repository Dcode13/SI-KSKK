"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { Button, Label } from "@/core/ui";
import { tambahOpdAction } from "../actions";
import { uraiDaftar } from "../urai";

/** Tambah satu atau banyak OPD: satu baris satu OPD, bisa ditempel dari Excel. Pratinjau memakai pengurai yang sama dengan server. */
export function FormTambahOpd({ kodeTerpakai }: { kodeTerpakai: string[] }) {
  const [teks, setTeks] = useState("");
  const [s, kirim, sedang] = useActionState(tambahOpdAction, undefined);
  const lihat = teks.trim() ? uraiDaftar(teks, new Set(kodeTerpakai)) : null;
  if (s?.berhasil) return <p role="status" className="rounded-xl bg-sukses-1 px-4 py-3 text-sm font-bold text-sukses">{s.pesan}</p>;
  return (
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4">
      <div>
        <Label htmlFor="opd-daftar">Daftar perangkat daerah, satu baris satu OPD</Label>
        <textarea
          id="opd-daftar"
          name="daftar"
          rows={7}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          spellCheck={false}
          placeholder={"Dinas Perhubungan ; Dishub\nSekretariat DPRD ; Setwan\nKecamatan Kwandang"}
          className="w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617]"
          aria-describedby="opd-daftar-ket"
        />
        <p id="opd-daftar-ket" className="mt-1 text-[13px] text-redup">Tulis <b className="text-tinta">Nama ; Singkatan</b>. Singkatan boleh dikosongkan. Dua kolom dari Excel (nama dan singkatan) bisa langsung ditempel.</p>
      </div>
      {lihat && (
        <div className="space-y-2 text-sm">
          {lihat.galat.length > 0 && <ul className="list-disc rounded-md bg-bahaya-1 py-2 pr-3 pl-8 text-[13px]">{lihat.galat.map((g) => <li key={g}>{g}</li>)}</ul>}
          {lihat.baris.length > 0 && (
            <div className="max-h-60 overflow-y-auto rounded-md border border-garis">
              <table className="w-full text-[13px]">
                <thead className="sticky top-0 bg-cekung text-left text-redup"><tr><th className="px-3 py-1.5 font-semibold">Nama</th><th className="px-3 py-1.5 font-semibold">Singkatan</th><th className="px-3 py-1.5 font-semibold">Kode</th></tr></thead>
                <tbody>{lihat.baris.map((b) => <tr key={b.kode} className="border-t border-garis"><td className="px-3 py-1.5">{b.nama}</td><td className="px-3 py-1.5">{b.singkatan ?? "–"}</td><td className="px-3 py-1.5 font-mono">{b.kode}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {s?.pesan && (
        <div role="alert" className="text-[13px] text-bahaya">
          <p className="font-bold">{s.pesan}</p>
          {s.rincian && <ul className="mt-1 list-disc pl-5">{s.rincian.map((g) => <li key={g}>{g}</li>)}</ul>}
        </div>
      )}
      <Button type="submit" variant="utama" disabled={sedang || !lihat?.baris.length || lihat.galat.length > 0}><Plus aria-hidden="true" /> {sedang ? "Menyimpan…" : `Tambahkan${lihat?.baris.length ? ` ${lihat.baris.length} OPD` : ""}`}</Button>
    </form>
  );
}

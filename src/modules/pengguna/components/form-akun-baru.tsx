"use client";

import { useActionState, useState } from "react";
import { Button, Label } from "@/core/ui";
import { buatAkunAction } from "../actions";
import type { InputAkunBaru } from "../schema";
import { KartuSandi } from "./kartu-sandi";
import { Kolom } from "./kolom";

type Peran = InputAkunBaru["peran"];
const DINAS: { nilai: Peran; label: string; isi: string }[] = [
  { nilai: "operator", label: "Operator OPD", isi: "Staf yang mengisi realisasi dan mengunggah dokumen." },
  { nilai: "kepala_opd", label: "Kepala OPD", isi: "Kepala dinas atau badan; bisa melihat dan mengisi untuk OPD-nya." },
];
const TIM: typeof DINAS = [
  { nilai: "sekretariat", label: "Sekretariat", isi: "Memeriksa berkas, mengelola Instrumen dan tahun kerja." },
  { nilai: "koordinator", label: "Koordinator Dimensi", isi: "Memantau satu atau beberapa dimensi." },
  { nilai: "sekretaris", label: "Sekretaris Tim", isi: "Menetapkan nilai akhir." },
  { nilai: "ketua", label: "Ketua Tim", isi: "Sekretaris Daerah." },
  { nilai: "pengarah", label: "Pengarah", isi: "Bupati dan Wakil Bupati." },
  { nilai: "admin", label: "Admin", isi: "Mengelola akun dan daftar OPD." },
];

/** Tambah akun. Username diusulkan otomatis dari peran dan OPD, boleh diubah. */
export function FormAkunBaru({
  opd,
  dimensi,
  opdAwal,
  peranAwal,
}: {
  opd: { id: string; kode: string; nama: string }[];
  dimensi: { no: number; nama: string }[];
  opdAwal: string;
  peranAwal: Peran;
}) {
  const [s, kirim, sedang] = useActionState(buatAkunAction, undefined);
  const [opdId, setOpdId] = useState(opdAwal);
  const [peran, setPeran] = useState<Peran>(peranAwal);
  const [dipilih, setDipilih] = useState<number[]>([]);
  const [username, setUsername] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [nip, setNip] = useState("");
  const [email, setEmail] = useState("");
  const [jabatan, setJabatan] = useState("");
  const dinas = peran === "operator" || peran === "kepala_opd";
  const koordinator = peran === "koordinator";
  const kode = opd.find((o) => o.id === opdId)?.kode;
  const usulan = dinas
    ? kode ? `${peran === "operator" ? "operator" : "kepala"}.${kode}` : ""
    : koordinator
      ? dipilih.length ? `koordinator.${dipilih.map((n) => `d${n}`).join("")}` : ""
      : peran;
  const g = s?.galat ?? {};

  if (s?.akun) return <KartuSandi akun={s.akun} judul="Akun berhasil dibuat" />;

  return (
    // React mengosongkan formulir setelah action; tanpa onReset, pilihan OPD dan peran di layar kembali ke awal saat isian ditolak.
    <form action={kirim} onReset={(e) => e.preventDefault()} className="space-y-4" noValidate>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-[#4a617c]">Peran</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {[...DINAS, ...TIM].map((p) => (
            <label key={p.nilai} className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${peran === p.nilai ? "border-navy-7 bg-[#eef4fb]" : "border-garis-kuat"}`}>
              <input type="radio" name="peran" value={p.nilai} checked={peran === p.nilai} onChange={() => setPeran(p.nilai)} className="mt-1" />
              <span><b className="block text-sm text-judul">{p.label}</b><span className="text-[13px] text-redup">{p.isi}</span></span>
            </label>
          ))}
        </div>
        {g.peran && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.peran}</p>}
      </fieldset>

      {koordinator && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-[#4a617c]">Dimensi yang dikoordinasikan</legend>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {dimensi.map((d) => (
              <label key={d.no} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  name="dimensi"
                  value={d.no}
                  checked={dipilih.includes(d.no)}
                  onChange={(e) => setDipilih((x) => (e.target.checked ? [...x, d.no].sort((a, b) => a - b) : x.filter((n) => n !== d.no)))}
                />
                {d.no}. {d.nama}
              </label>
            ))}
          </div>
          {g.dimensi && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.dimensi}</p>}
        </fieldset>
      )}

      {(dinas || koordinator) && (
        <div>
          <Label htmlFor="akun-opd">{koordinator ? "Juga Kepala OPD di (boleh kosong)" : "Perangkat daerah"}</Label>
          <select
            id="akun-opd"
            name="opdId"
            value={opdId}
            onChange={(e) => setOpdId(e.target.value)}
            aria-invalid={g.opdId ? true : undefined}
            className="min-h-11 w-full rounded-md border border-garis-kuat bg-panel px-3 text-base text-[#304760]"
          >
            <option value="">{koordinator ? "Tidak merangkap Kepala OPD" : "Pilih perangkat daerah…"}</option>
            {opd.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}
          </select>
          {g.opdId && <p className="mt-1 text-[13px] font-bold text-bahaya">{g.opdId}</p>}
        </div>
      )}

      <Kolom name="nama" label="Nama lengkap" value={nama} onChange={(e) => setNama(e.target.value)} galat={g.nama} maxLength={120} autoComplete="off" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Kolom name="nip" label="NIP (boleh kosong)" value={nip} onChange={(e) => setNip(e.target.value)} galat={g.nip} bantu="18 angka. Bila diisi, bisa dipakai untuk masuk." inputMode="numeric" autoComplete="off" />
        <Kolom name="jabatan" label="Jabatan (boleh kosong)" value={jabatan} onChange={(e) => setJabatan(e.target.value)} galat={g.jabatan} maxLength={120} autoComplete="off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Kolom name="email" label="Email (boleh kosong)" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} galat={g.email} bantu="Bila diisi, bisa dipakai untuk masuk." maxLength={60} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        <Kolom name="username" label="Username untuk masuk" value={username ?? usulan} onChange={(e) => setUsername(e.target.value)} galat={g.username} bantu="Diusulkan otomatis, boleh diubah." maxLength={40} autoCapitalize="none" autoComplete="off" spellCheck={false} required />
      </div>
      {s?.pesan && <p role="alert" className="text-sm font-semibold text-bahaya">{s.pesan}</p>}
      <Button type="submit" variant="utama" disabled={sedang}>{sedang ? "Membuat akun…" : "Buat akun"}</Button>
      <p className="text-[13px] text-redup">Kata sandi sementara dibuat otomatis dan ditampilkan setelah akun jadi.</p>
    </form>
  );
}

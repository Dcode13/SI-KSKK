"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/core/ui";
import type { AkunSandi } from "../actions";

/** Kata sandi sementara, tampil sekali saja setelah akun dibuat atau direset. */
export function KartuSandi({ akun, judul }: { akun: AkunSandi; judul: string }) {
  const [status, setStatus] = useState<"siap" | "tersalin" | "gagal">("siap");
  const salin = async () => {
    try {
      await navigator.clipboard.writeText(
        `Akun SI KSKK\nNama: ${akun.nama}\n${akun.email ? `Email: ${akun.email}\n` : ""}Username: ${akun.username}\nKata sandi sementara: ${akun.sandi}\nKata sandi wajib diganti saat pertama masuk.`,
      );
      setStatus("tersalin");
    } catch {
      setStatus("gagal");
    }
  };
  return (
    <div role="status" className="space-y-3 rounded-xl border border-[#c9eed6] bg-[#f3fbf6] p-5">
      <p className="font-bold text-sukses">{judul}</p>
      <dl className="grid grid-cols-[9em_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
        <dt className="text-redup">Nama</dt><dd className="font-semibold">{akun.nama}</dd>
        {akun.email && <><dt className="text-redup">Email</dt><dd className="wrap-break-word font-mono text-base font-bold">{akun.email}</dd></>}
        <dt className="text-redup">Username</dt><dd className="font-mono text-base font-bold">{akun.username}</dd>
        <dt className="text-redup">Kata sandi sementara</dt><dd className="font-mono text-lg font-bold tracking-wide text-judul">{akun.sandi}</dd>
      </dl>
      <p className="text-[13px] text-[#9a5b14]">
        <b>Salin sekarang.</b> Kata sandi ini tidak bisa dilihat lagi setelah jendela ditutup. Berikan langsung kepada pemilik akun; sistem
        mewajibkannya mengganti kata sandi saat pertama masuk.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="utama" onClick={salin}>
          {status === "tersalin" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {status === "tersalin" ? "Tersalin" : "Salin data masuk & kata sandi"}
        </Button>
        {status === "gagal" && <span className="text-[13px] font-semibold text-bahaya">Tidak bisa menyalin otomatis. Blok teksnya lalu salin.</span>}
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { tandaiDibacaAction } from "../actions";

/**
 * Menandai catatan sudah dibaca begitu benar-benar tampil di layar. Tidak dilakukan saat halaman
 * disusun di server, karena Next.js juga menyusun halaman untuk tautan yang belum diklik.
 */
export function TandaiDibaca({ daftar }: { daftar: { jenis: "masalah" | "rekomendasi"; id: string; versi: number }[] }) {
  const kunci = JSON.stringify(daftar);
  useEffect(() => {
    if (kunci !== "[]") void tandaiDibacaAction(kunci);
  }, [kunci]);
  return null;
}

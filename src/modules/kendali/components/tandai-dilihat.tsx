"use client";

import { useEffect } from "react";
import { tandaiDilihatAction } from "../actions";

/** Menghapus tanda kabar baru begitu rekomendasi benar-benar tampil di layar (bukan saat dirender server). */
export function TandaiDilihat({ id, versi }: { id: string; versi: number }) {
  useEffect(() => {
    void tandaiDilihatAction(id, versi);
  }, [id, versi]);
  return null;
}

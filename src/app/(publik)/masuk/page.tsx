import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { penggunaSaatIni } from "@/core/auth/saat-ini";
import { HalamanMasuk } from "@/modules/autentikasi";

export const metadata: Metadata = { title: "Masuk" };

export default async function Masuk() {
  if (await penggunaSaatIni()) redirect("/beranda");
  return <HalamanMasuk />;
}

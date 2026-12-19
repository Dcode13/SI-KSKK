import type { StatusForm } from "@/core/lib/form";

export function Pesan({ s }: { s: StatusForm }) {
  if (!s?.pesan) return null;
  return <p role={s.berhasil ? "status" : "alert"} className={`text-[13px] font-semibold ${s.berhasil ? "text-sukses" : "text-bahaya"}`}>{s.pesan}</p>;
}

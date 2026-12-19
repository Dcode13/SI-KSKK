"use client";

import { Paperclip } from "lucide-react";
import { useState } from "react";

/** Satu lampiran opsional. */
export function Lampiran({ galat }: { galat?: string }) {
  const [nama, setNama] = useState<string | null>(null);
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-[#4a617c]">Lampiran (boleh kosong)</p>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-dashed border-[#9db7d3] bg-[#f6f9fd] px-3 text-sm focus-within:ring-4 focus-within:ring-[#3b82f617] hover:bg-[#eef4fb]">
        <Paperclip className="size-5 flex-none text-navy-7" aria-hidden="true" />
        <span className={`min-w-0 flex-1 truncate ${nama ? "font-semibold text-tinta" : "text-redup"}`}>{nama ?? "Pilih berkas: PDF, gambar, Word, atau Excel, maksimal 10 MB"}</span>
        <input name="berkas" type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx" className="sr-only" onChange={(e) => setNama(e.target.files?.[0]?.name ?? null)} />
      </label>
      {galat && <p className="mt-1 text-[13px] font-bold text-bahaya">{galat}</p>}
    </div>
  );
}

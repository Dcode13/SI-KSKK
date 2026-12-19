import { LogOut } from "lucide-react";
import { keluarAction } from "../actions";

export function TombolKeluar({ className }: { className?: string }) {
  return (
    <form action={keluarAction}>
      <button type="submit" className={className}>
        <LogOut aria-hidden="true" className="size-4" />
        Keluar
      </button>
    </form>
  );
}

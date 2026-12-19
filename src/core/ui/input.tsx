import type * as React from "react";
import { cn } from "@/core/lib/cn";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "min-h-11 w-full rounded-md border border-garis-kuat bg-panel px-3 py-2 text-base text-[#304760] outline-none transition-[border-color,box-shadow] placeholder:text-[#8a9bb0] focus:border-[#7fa9d7] focus:ring-4 focus:ring-[#3b82f617] aria-invalid:border-bahaya",
        className,
      )}
      {...props}
    />
  );
}

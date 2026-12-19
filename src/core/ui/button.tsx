import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "@/core/lib/cn";

// Tombol bergaya shadcn dengan warna SI KSKK.
const variasiTombol = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        utama: "bg-navy text-white hover:bg-[#254c70]",
        garis: "border border-garis-kuat bg-panel text-tinta hover:bg-[#f1f5f8]",
        hantu: "text-[#3e6489] hover:bg-[#edf1f6]",
        bahaya: "bg-bahaya text-white hover:bg-[#991b1b]",
      },
      size: { biasa: "", kecil: "min-h-9 px-3 text-[13px]" },
    },
    defaultVariants: { variant: "garis", size: "biasa" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof variasiTombol> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(variasiTombol({ variant, size }), className)} {...props} />;
}

// Top-bar link to the tray with a live drink count.
"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useTrayCount } from "@/features/checkout/tray-store";

export function TrayButton() {
  const count = useTrayCount();
  return (
    <Button asChild variant="ghost" size="icon" className="relative size-11 rounded-full">
      <Link
        href="/tray"
        aria-label={count ? `Tray, ${count} ${count === 1 ? "drink" : "drinks"}` : "Tray"}
      >
        <ShoppingBag className="size-5" aria-hidden />
        {count ? (
          <span className="absolute top-1 right-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground tabular-nums">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

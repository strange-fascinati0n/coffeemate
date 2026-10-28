// Bottom tab bar on phones and a left side rail on desktop.
"use client";

import { Coffee } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActive, NAV_ITEMS } from "./nav-items";

export function AppNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      {/* Desktop rail */}
      <nav
        aria-label="Main"
        className="glass fixed inset-y-0 left-0 z-40 hidden w-56 flex-col border-r px-3 py-5 md:flex"
      >
        <Link
          href="/"
          className="mb-6 flex items-center gap-2 px-3 text-lg font-semibold tracking-tight"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Coffee className="size-5" aria-hidden />
          </span>
          CoffeeMate
        </Link>
        <ul className="space-y-1">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/15 text-brand-ink"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Phone tab bar */}
      <nav
        aria-label="Main"
        className="glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t md:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {items.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                    active ? "text-brand-ink" : "text-muted-foreground",
                  )}
                >
                  <Icon
                    className={cn("size-6 transition-transform", active && "scale-110")}
                    aria-hidden
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

// Sticky top bar with the brand, tray link and theme toggle.
import { Coffee } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { TrayButton } from "./tray-button";

export function TopBar() {
  return (
    <header className="glass pt-safe sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight md:hidden">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Coffee className="size-4" aria-hidden />
          </span>
          CoffeeMate
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <TrayButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

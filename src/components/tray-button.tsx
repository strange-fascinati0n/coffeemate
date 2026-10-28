// Top-bar link to the tray (item count arrives with the checkout feature).
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function TrayButton() {
  return (
    <Button asChild variant="ghost" size="icon" className="size-11 rounded-full">
      <Link href="/tray" aria-label="Tray">
        <ShoppingBag className="size-5" aria-hidden />
      </Link>
    </Button>
  );
}

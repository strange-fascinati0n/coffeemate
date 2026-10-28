// Friendly 404 for missing pages and denied admin routes.
import { Coffee } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-muted">
        <Coffee className="size-8 text-brand-ink" aria-hidden />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">This cup is empty</h1>
      <p className="max-w-xs text-muted-foreground">
        We couldn&apos;t find that page. Let&apos;s get you back to brewing.
      </p>
      <Button asChild size="lg" className="h-12">
        <Link href="/">Go home</Link>
      </Button>
    </main>
  );
}

// Friendly error page with a retry button (no technical details).
"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Something spilled</h1>
      <p className="max-w-xs text-muted-foreground">Something went wrong. Try again.</p>
      <Button size="lg" className="h-12" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}

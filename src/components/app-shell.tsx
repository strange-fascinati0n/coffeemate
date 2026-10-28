// Signed-in frame: top bar, navigation and the scrollable content area.
import type { ReactNode } from "react";
import { AppNav } from "./app-nav";
import { TopBar } from "./top-bar";

export function AppShell({ isAdmin, children }: { isAdmin: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh md:pl-56">
      <TopBar />
      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:px-8 md:pb-12">
        {children}
      </main>
      <AppNav isAdmin={isAdmin} />
    </div>
  );
}

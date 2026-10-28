// Protected layout: every screen inside needs a signed-in user.
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/authz";
import { can } from "@/server/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AppShell isAdmin={can(user.role, "admin.dashboard")}>{children}</AppShell>;
}

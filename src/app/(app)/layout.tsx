// Protected layout: every screen inside needs a signed-in user.
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { OnboardingGate } from "@/features/onboarding/onboarding";
import { getProfile } from "@/features/rewards/queries";
import { requireUser } from "@/server/authz";
import { can } from "@/server/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  return (
    <AppShell isAdmin={can(user.role, "admin.dashboard")}>
      {children}
      <Suspense>
        <OnboardingGate needed={!profile.onboardedAt} />
      </Suspense>
    </AppShell>
  );
}

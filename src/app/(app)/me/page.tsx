// Me tab: level, wallet, badges, activity, settings.
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeSegmented } from "@/components/theme-toggle";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/features/accounts/service";
import { LocationsSection } from "@/features/locations/components/locations-section";
import { listLocations } from "@/features/locations/queries";
import { LevelRing } from "@/features/rewards/components/level-ring";
import { BadgeGrid, LedgerList, WalletPanel } from "@/features/rewards/components/rewards-panels";
import { getProfile, listBadges, listLedger } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Me" };

export default async function MePage() {
  const user = await requirePermission("order.viewOwn");
  const [profile, ledger, badges, locations] = await Promise.all([
    getProfile(user.id),
    listLedger(user.id),
    listBadges(user.id),
    listLocations(user.id),
  ]);

  return (
    <>
      <PageHeader
        title={user.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {user.email}
            <Badge variant={user.role === "admin" ? "default" : "secondary"}>
              {ROLE_LABEL[user.role]}
            </Badge>
          </span>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section className="glass rounded-3xl border p-4" aria-label="Level">
            <LevelRing info={profile.levelInfo} exp={profile.exp} />
          </section>
          <WalletPanel beans={profile.beans} coinsCentavos={profile.coinsCentavos} />
          <LedgerList rows={ledger} />
        </div>
        <div className="space-y-4">
          <BadgeGrid unlocked={new Map(badges.map((b) => [b.badgeKey, b.unlockedAt]))} />
          <LocationsSection locations={locations} />
          <section
            className="glass space-y-3 rounded-3xl border p-4"
            aria-labelledby="settings-title"
          >
            <h2 id="settings-title" className="font-semibold">
              Appearance
            </h2>
            <ThemeSegmented />
            <Button asChild variant="outline" className="h-11">
              <Link href="/?intro=1">Replay intro</Link>
            </Button>
          </section>
          <SignOutButton />
        </div>
      </div>
    </>
  );
}

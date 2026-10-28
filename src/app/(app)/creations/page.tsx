// My Barista Creations: saved drinks with one-tap reorder and sharing.
import { Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { CreationCard } from "@/features/creations/components/creation-card";
import { listCreations } from "@/features/creations/queries";
import { getProfile } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "My Creations" };

export default async function CreationsPage() {
  const user = await requirePermission("creation.manage");
  const [creations, profile] = await Promise.all([listCreations(user.id), getProfile(user.id)]);

  return (
    <>
      <PageHeader
        title="My Barista Creations"
        actions={
          creations.length ? (
            <Button asChild className="h-11">
              <Link href="/build">Build a drink</Link>
            </Button>
          ) : null
        }
      />
      {creations.length === 0 ? (
        <div className="glass flex flex-col items-center gap-4 rounded-3xl border p-8 text-center">
          <Sparkles className="size-10 text-muted-foreground" aria-hidden />
          <p className="text-lg font-medium">Your creations will live here. Build one to start.</p>
          <Button asChild size="lg" className="h-12">
            <Link href="/build">Build a drink</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {creations.map((c) => (
            <CreationCard
              key={c.id}
              level={profile.levelInfo.level}
              creation={{ id: c.id, name: c.name, iconKey: c.iconKey, recipe: c.recipe }}
            />
          ))}
        </ul>
      )}
    </>
  );
}

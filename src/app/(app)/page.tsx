// Home: greeting, level, build button, order again, seasonal banner.
import { Coffee, Leaf } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { listCreations } from "@/features/creations/queries";
import { OrderAgainRow } from "@/features/orders/components/order-again-row";
import { pickOrderAgain } from "@/features/orders/order-again";
import { recentOrderedDrinks } from "@/features/orders/queries";
import { LevelRing } from "@/features/rewards/components/level-ring";
import { getProfile } from "@/features/rewards/queries";
import { requireUser } from "@/server/authz";

function greeting(now: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila",
      hour: "numeric",
      hour12: false,
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function HomePage() {
  const user = await requireUser();
  const [profile, ordered, creations] = await Promise.all([
    getProfile(user.id),
    recentOrderedDrinks(user.id),
    listCreations(user.id),
  ]);
  const again = pickOrderAgain([
    ...ordered.map((o) => ({
      name: o.name,
      recipe: o.recipe,
      at: o.createdAt,
      kind: "order" as const,
    })),
    ...creations.map((c) => ({
      name: c.name,
      recipe: c.recipe,
      at: c.createdAt,
      kind: "creation" as const,
      creationId: c.id,
    })),
  ]);
  const firstName = user.name.split(" ")[0] ?? user.name;

  return (
    <div className="space-y-5">
      <section className="glass grid gap-5 rounded-3xl border p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {greeting(new Date())}, {firstName}
          </h1>
          <LevelRing info={profile.levelInfo} exp={profile.exp} size={96} />
        </div>
        <Button asChild size="lg" className="h-14 rounded-2xl px-6 text-base">
          <Link href="/build">
            <Coffee aria-hidden />
            Build a drink
          </Link>
        </Button>
      </section>

      <section aria-labelledby="again-title" className="space-y-3">
        <h2 id="again-title" className="text-lg font-semibold">
          {again.length ? "Order again" : "Build your first drink"}
        </h2>
        {again.length ? (
          <OrderAgainRow
            level={profile.levelInfo.level}
            items={again.map((a, i) => ({
              key: `${a.kind}-${i}`,
              name: a.name,
              recipe: a.recipe,
              creationId: a.creationId,
            }))}
          />
        ) : (
          <div className="glass flex flex-col items-start gap-3 rounded-3xl border p-5">
            <p className="text-muted-foreground">
              Pick a base, pull your shots and make it yours. Your favourites will show up here for
              one-tap reorders.
            </p>
            <Button asChild className="h-11">
              <Link href="/build">Start building</Link>
            </Button>
          </div>
        )}
      </section>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#c2410c] to-[#d97706] p-5 text-[#fdfbf7]">
        <Leaf className="absolute -right-4 -bottom-6 size-32 opacity-20" aria-hidden />
        <p className="text-xs font-semibold tracking-wider uppercase">Autumn season</p>
        <h2 className="mt-1 text-xl font-semibold">Pumpkin Spice is back</h2>
        <p className="mt-1 max-w-md text-sm text-[#fdfbf7]/90">
          Add Pumpkin Spice syrup and a dash of cinnamon to unlock the Autumn Purist badge.
        </p>
        <Button
          asChild
          variant="secondary"
          className="mt-3 h-11 bg-[#fdfbf7] text-[#451a03] hover:bg-[#fdfbf7]/90"
        >
          <Link href="/build?base=cafe-latte">Try it in a latte</Link>
        </Button>
      </section>
    </div>
  );
}

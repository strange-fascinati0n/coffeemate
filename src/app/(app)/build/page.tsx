// Barista Builder route: loads the user's level and an optional starting base.
import type { Metadata } from "next";
import { Builder } from "@/features/builder/components/builder";
import { defaultRecipe, getPreset } from "@/features/builder/catalog";
import { getProfile } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Build" };

export default async function BuildPage({ searchParams }: PageProps<"/build">) {
  const user = await requirePermission("order.create");
  const [{ levelInfo }, params] = await Promise.all([getProfile(user.id), searchParams]);
  const base =
    typeof params.base === "string" && getPreset(params.base) ? defaultRecipe(params.base) : null;
  return <Builder level={levelInfo.level} initialRecipe={base} />;
}

// Barista Builder route: level, optional base or creation to start from.
import type { Metadata } from "next";
import { z } from "zod";
import { BuilderWithActions } from "@/features/builder/components/builder-with-actions";
import { defaultRecipe, getPreset, type Recipe } from "@/features/builder/catalog";
import { salvageRecipe } from "@/features/builder/recipe";
import { getOwnCreation } from "@/features/creations/queries";
import { getProfile } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Build" };

export default async function BuildPage({ searchParams }: PageProps<"/build">) {
  const user = await requirePermission("order.create");
  const [{ levelInfo }, params] = await Promise.all([getProfile(user.id), searchParams]);

  let initial: Recipe | null = null;
  let initialName: string | undefined;
  let notice: string | null = null;
  const creationId = typeof params.creation === "string" ? params.creation : null;
  if (creationId && z.uuid().safeParse(creationId).success) {
    const creation = await getOwnCreation(user.id, creationId);
    const salvaged = creation ? salvageRecipe(creation.recipe, levelInfo.level) : null;
    if (creation && salvaged) {
      initial = salvaged;
      initialName = creation.name;
      if (params.update === "1")
        notice = "This drink needs an update. We kept the parts that still work.";
    }
  } else if (typeof params.base === "string" && getPreset(params.base)) {
    initial = defaultRecipe(params.base);
  }

  return (
    <BuilderWithActions
      level={levelInfo.level}
      initialRecipe={initial}
      initialName={initialName}
      notice={notice}
    />
  );
}

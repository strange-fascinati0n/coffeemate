// Creation actions: save, rename, change icon, archive (own rows only).
"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recipeHash, validateRecipe } from "@/features/builder/recipe";
import { levelForExp } from "@/features/rewards/levels";
import { badgesForCreation, EXP_NEW_CREATION } from "@/features/rewards/service";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { requirePermission } from "@/server/authz";
import { db } from "@/server/db";
import { creations, profiles, userBadges } from "@/server/db/schema";
import {
  CREATION_ICONS,
  duplicateMessage,
  earnsCreationExp,
  findDuplicate,
  NAME_MAX,
  normalizeName,
} from "./service";

const nameSchema = z
  .string()
  .transform(normalizeName)
  .pipe(
    z
      .string()
      .min(1, { error: "Give your creation a name." })
      .max(NAME_MAX, { error: `Keep it to ${NAME_MAX} characters.` }),
  );
const iconSchema = z.enum(CREATION_ICONS);

class CreationError extends Error {}

export async function saveCreationAction(input: {
  name: string;
  iconKey: string;
  recipe: unknown;
}): Promise<ActionResult<{ id: string; expEarned: number; newBadges: string[] }>> {
  const user = await requirePermission("creation.manage");
  const name = nameSchema.safeParse(input.name);
  const icon = iconSchema.safeParse(input.iconKey);
  if (!name.success) return fail(name.error.issues[0]?.message);
  if (!icon.success) return fail("Pick an icon.");

  try {
    const result = await db.transaction(async (tx) => {
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.userId, user.id))
        .for("update");
      if (!profile) throw new CreationError("Something went wrong. Try again.");
      const check = validateRecipe(input.recipe, { level: levelForExp(profile.exp).level });
      if (!check.ok) throw new CreationError(check.errors[0]);
      const hash = recipeHash(check.recipe);

      const mine = await tx
        .select({
          name: creations.name,
          recipeHash: creations.recipeHash,
          archivedAt: creations.archivedAt,
        })
        .from(creations)
        .where(eq(creations.userId, user.id));
      const dup = findDuplicate(mine, hash);
      if (dup) throw new CreationError(duplicateMessage(dup.name));
      const expEarned = earnsCreationExp(mine, hash) ? EXP_NEW_CREATION : 0;

      const [row] = await tx
        .insert(creations)
        .values({
          userId: user.id,
          name: name.data,
          iconKey: icon.data,
          recipe: check.recipe,
          recipeHash: hash,
        })
        .returning({ id: creations.id });
      if (expEarned) {
        await tx
          .update(profiles)
          .set({ exp: sql`${profiles.exp} + ${expEarned}` })
          .where(eq(profiles.userId, user.id));
      }

      const owned = new Set(
        (
          await tx
            .select({ k: userBadges.badgeKey })
            .from(userBadges)
            .where(eq(userBadges.userId, user.id))
        ).map((b) => b.k),
      );
      const active = mine.filter((c) => c.archivedAt === null).length + 1;
      const newBadges = badgesForCreation({
        recipe: check.recipe,
        activeCreationCount: active,
        owned,
      });
      if (newBadges.length) {
        await tx
          .insert(userBadges)
          .values(newBadges.map((badgeKey) => ({ userId: user.id, badgeKey })))
          .onConflictDoNothing();
      }
      return { id: row!.id, expEarned, newBadges };
    });
    revalidatePath("/creations");
    revalidatePath("/me");
    revalidatePath("/");
    return ok(result);
  } catch (error) {
    if (error instanceof CreationError) return fail(error.message);
    return fail();
  }
}

const idSchema = z.uuid();
const own = (userId: string, id: string) =>
  and(eq(creations.id, id), eq(creations.userId, userId), isNull(creations.archivedAt));

export async function renameCreationAction(id: string, name: string): Promise<ActionResult> {
  const user = await requirePermission("creation.manage");
  const parsed = nameSchema.safeParse(name);
  if (!idSchema.safeParse(id).success) return fail();
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const rows = await db
    .update(creations)
    .set({ name: parsed.data })
    .where(own(user.id, id))
    .returning({ id: creations.id });
  revalidatePath("/creations");
  return rows.length ? ok(undefined) : fail("That creation no longer exists.");
}

export async function changeCreationIconAction(id: string, iconKey: string): Promise<ActionResult> {
  const user = await requirePermission("creation.manage");
  const parsed = iconSchema.safeParse(iconKey);
  if (!idSchema.safeParse(id).success || !parsed.success) return fail();
  const rows = await db
    .update(creations)
    .set({ iconKey: parsed.data })
    .where(own(user.id, id))
    .returning({ id: creations.id });
  revalidatePath("/creations");
  return rows.length ? ok(undefined) : fail("That creation no longer exists.");
}

export async function archiveCreationAction(id: string): Promise<ActionResult> {
  const user = await requirePermission("creation.manage");
  if (!idSchema.safeParse(id).success) return fail();
  const rows = await db
    .update(creations)
    .set({ archivedAt: new Date() })
    .where(own(user.id, id))
    .returning({ id: creations.id });
  revalidatePath("/creations");
  revalidatePath("/");
  return rows.length ? ok(undefined) : fail("That creation no longer exists.");
}

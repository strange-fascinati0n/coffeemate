// Saved-location actions: add, edit, make default, archive (own rows only).
"use server";

import { and, count, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { requirePermission } from "@/server/authz";
import { db, type Tx } from "@/server/db";
import { savedLocations } from "@/server/db/schema";
import { locationSchema, type LocationInput } from "./schema";
import { canAddLocation, LIMIT_MESSAGE, nextDefaultAfterArchive, shouldBeDefault } from "./service";

const active = (userId: string) =>
  and(eq(savedLocations.userId, userId), isNull(savedLocations.archivedAt));

function refresh() {
  revalidatePath("/me");
  revalidatePath("/checkout");
}

async function clearDefault(tx: Tx, userId: string) {
  await tx
    .update(savedLocations)
    .set({ isDefault: false })
    .where(and(active(userId), eq(savedLocations.isDefault, true)));
}

export async function createLocationAction(
  input: LocationInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await requirePermission("location.manage");
  const parsed = locationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const { makeDefault, landmark, ...fields } = parsed.data;

  const result = await db.transaction(async (tx) => {
    const [{ n }] = (await tx
      .select({ n: count() })
      .from(savedLocations)
      .where(active(user.id))) as [{ n: number }];
    if (!canAddLocation(n)) return fail(LIMIT_MESSAGE);
    const isDefault = shouldBeDefault(n, makeDefault);
    if (isDefault) await clearDefault(tx, user.id);
    const [row] = await tx
      .insert(savedLocations)
      .values({ ...fields, landmark: landmark || null, isDefault, userId: user.id })
      .returning({ id: savedLocations.id });
    return ok({ id: row!.id });
  });
  refresh();
  return result;
}

const idSchema = z.uuid();

export async function updateLocationAction(
  id: string,
  input: LocationInput,
): Promise<ActionResult> {
  const user = await requirePermission("location.manage");
  const parsed = locationSchema.safeParse(input);
  if (!idSchema.safeParse(id).success || !parsed.success)
    return fail(parsed.error?.issues[0]?.message);
  const { makeDefault, landmark, ...fields } = parsed.data;

  const result = await db.transaction(async (tx) => {
    if (makeDefault) await clearDefault(tx, user.id);
    const updated = await tx
      .update(savedLocations)
      .set({ ...fields, landmark: landmark || null, ...(makeDefault ? { isDefault: true } : {}) })
      .where(and(active(user.id), eq(savedLocations.id, id)))
      .returning({ id: savedLocations.id });
    return updated.length ? ok(undefined) : fail("That address no longer exists.");
  });
  refresh();
  return result;
}

export async function setDefaultLocationAction(id: string): Promise<ActionResult> {
  const user = await requirePermission("location.manage");
  if (!idSchema.safeParse(id).success) return fail();
  const result = await db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: savedLocations.id })
      .from(savedLocations)
      .where(and(active(user.id), eq(savedLocations.id, id)));
    if (!target) return fail("That address no longer exists.");
    await clearDefault(tx, user.id);
    await tx.update(savedLocations).set({ isDefault: true }).where(eq(savedLocations.id, id));
    return ok(undefined);
  });
  refresh();
  return result;
}

export async function archiveLocationAction(id: string): Promise<ActionResult> {
  const user = await requirePermission("location.manage");
  if (!idSchema.safeParse(id).success) return fail();
  const result = await db.transaction(async (tx) => {
    const archived = await tx
      .update(savedLocations)
      .set({ archivedAt: new Date(), isDefault: false })
      .where(and(active(user.id), eq(savedLocations.id, id)))
      .returning({ id: savedLocations.id });
    if (!archived.length) return fail("That address no longer exists.");
    const remaining = await tx
      .select({
        id: savedLocations.id,
        isDefault: savedLocations.isDefault,
        createdAt: savedLocations.createdAt,
      })
      .from(savedLocations)
      .where(active(user.id));
    const next = nextDefaultAfterArchive(remaining);
    if (next)
      await tx.update(savedLocations).set({ isDefault: true }).where(eq(savedLocations.id, next));
    return ok(undefined);
  });
  refresh();
  return result;
}

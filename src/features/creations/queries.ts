// Reads the signed-in user's creations.
import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import { creations } from "@/server/db/schema";

export type CreationRow = typeof creations.$inferSelect;

export async function listCreations(userId: string): Promise<CreationRow[]> {
  return db
    .select()
    .from(creations)
    .where(and(eq(creations.userId, userId), isNull(creations.archivedAt)))
    .orderBy(desc(creations.createdAt));
}

export async function getOwnCreation(userId: string, id: string): Promise<CreationRow | null> {
  const [row] = await db
    .select()
    .from(creations)
    .where(and(eq(creations.id, id), eq(creations.userId, userId), isNull(creations.archivedAt)));
  return row ?? null;
}

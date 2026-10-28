// Reads the signed-in user's active saved locations.
import "server-only";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import { savedLocations } from "@/server/db/schema";

export type SavedLocation = typeof savedLocations.$inferSelect;

export async function listLocations(userId: string): Promise<SavedLocation[]> {
  return db
    .select()
    .from(savedLocations)
    .where(and(eq(savedLocations.userId, userId), isNull(savedLocations.archivedAt)))
    .orderBy(desc(savedLocations.isDefault), asc(savedLocations.createdAt));
}

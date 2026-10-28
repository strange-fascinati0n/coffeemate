// Profile reads: EXP, level and wallet balances for the signed-in user.
import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { profiles, userBadges, walletLedger } from "@/server/db/schema";
import { levelForExp } from "./levels";

export async function getProfile(userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const profile = row ?? { userId, exp: 0, beans: 0, coinsCentavos: 0, onboardedAt: null };
  return { ...profile, levelInfo: levelForExp(profile.exp) };
}

export async function listLedger(userId: string, limit = 15) {
  return db
    .select()
    .from(walletLedger)
    .where(eq(walletLedger.userId, userId))
    .orderBy(desc(walletLedger.createdAt))
    .limit(limit);
}

export async function listBadges(userId: string) {
  return db.select().from(userBadges).where(eq(userBadges.userId, userId));
}

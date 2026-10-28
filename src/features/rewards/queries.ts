// Profile reads: EXP, level and wallet balances for the signed-in user.
import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { profiles } from "@/server/db/schema";
import { levelForExp } from "./levels";

export async function getProfile(userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const profile = row ?? { userId, exp: 0, beans: 0, coinsCentavos: 0, onboardedAt: null };
  return { ...profile, levelInfo: levelForExp(profile.exp) };
}

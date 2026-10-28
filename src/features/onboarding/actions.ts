// Marks the intro carousel as seen (finished or skipped).
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ok, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/server/authz";
import { db } from "@/server/db";
import { profiles } from "@/server/db/schema";

export async function completeOnboardingAction(): Promise<ActionResult> {
  const user = await requireUser();
  await db.update(profiles).set({ onboardedAt: new Date() }).where(eq(profiles.userId, user.id));
  revalidatePath("/", "layout");
  return ok(undefined);
}

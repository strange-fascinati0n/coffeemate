// Rewards actions: the demo CoffeeCoins top-up.
"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { requirePermission } from "@/server/authz";
import { db } from "@/server/db";
import { profiles, walletLedger } from "@/server/db/schema";
import { DEMO_TOPUP_CENTAVOS } from "./service";

export async function demoTopUpAction(): Promise<ActionResult<{ coinsCentavos: number }>> {
  const user = await requirePermission("order.create");
  try {
    const coins = await db.transaction(async (tx) => {
      await tx.insert(walletLedger).values({
        userId: user.id,
        currency: "coins",
        delta: DEMO_TOPUP_CENTAVOS,
        reason: "topup_demo",
      });
      const [row] = await tx
        .update(profiles)
        .set({ coinsCentavos: sql`${profiles.coinsCentavos} + ${DEMO_TOPUP_CENTAVOS}` })
        .where(eq(profiles.userId, user.id))
        .returning({ coinsCentavos: profiles.coinsCentavos });
      if (!row) throw new Error("profile missing");
      return row.coinsCentavos;
    });
    revalidatePath("/me");
    revalidatePath("/checkout");
    return ok({ coinsCentavos: coins });
  } catch {
    return fail();
  }
}

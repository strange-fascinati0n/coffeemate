// Admin actions: promote, demote and add admins.
"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { auth } from "@/server/auth";
import { requirePermission } from "@/server/authz";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { addAdminSchema } from "./schema";
import { canChangeRole, generateTempPassword, type Role } from "./service";

const setRoleInput = z.object({ userId: z.uuid(), role: z.enum(["user", "admin"]) });

export async function setRoleAction(input: { userId: string; role: Role }): Promise<ActionResult> {
  const actor = await requirePermission("admin.users.manageAdmins");
  const parsed = setRoleInput.safeParse(input);
  if (!parsed.success) return fail();
  const { userId, role } = parsed.data;

  const result = await db.transaction(async (tx) => {
    // Lock admin rows so two admins can't demote each other at once.
    const admins = await tx.execute<{ id: string }>(
      sql`select id from "user" where role = 'admin' for update`,
    );
    const [target] = await tx
      .select({ id: user.id, role: user.role })
      .from(user)
      .where(eq(user.id, userId));
    if (!target) return fail("That account no longer exists.");
    const check = canChangeRole(
      actor,
      { id: target.id, role: target.role === "admin" ? "admin" : "user" },
      role,
      admins.rows.length,
    );
    if (!check.allowed) return fail(check.reason);
    await tx.update(user).set({ role, updatedAt: new Date() }).where(eq(user.id, userId));
    return ok(undefined);
  });

  revalidatePath("/admin/users");
  return result;
}

export async function addAdminAction(input: {
  name: string;
  email: string;
}): Promise<ActionResult<{ promoted: boolean; tempPassword: string | null }>> {
  await requirePermission("admin.users.manageAdmins");
  const parsed = addAdminSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const { name, email } = parsed.data;

  const [existing] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.email, email));
  if (existing) {
    if (existing.role !== "admin") {
      await db
        .update(user)
        .set({ role: "admin", updatedAt: new Date() })
        .where(eq(user.id, existing.id));
    }
    revalidatePath("/admin/users");
    return ok({ promoted: true, tempPassword: null });
  }

  const tempPassword = generateTempPassword();
  try {
    await auth.api.createUser({
      body: { name, email, password: tempPassword, role: "admin" },
      headers: await headers(),
    });
  } catch {
    return fail();
  }
  revalidatePath("/admin/users");
  return ok({ promoted: false, tempPassword });
}

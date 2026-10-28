// Read queries for the admin users screen.
import "server-only";
import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { orders, profiles, user } from "@/server/db/schema";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date;
  exp: number;
  orderCount: number;
};

const orderCountSql = sql<number>`(select count(*)::int from ${orders} where ${orders.userId} = ${user.id})`;

export async function listUsers(search: string | undefined): Promise<AdminUserRow[]> {
  const q = search?.trim();
  const where = q ? or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`)) : undefined;
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      exp: profiles.exp,
      orderCount: orderCountSql,
    })
    .from(user)
    .leftJoin(profiles, eq(profiles.userId, user.id))
    .where(where)
    .orderBy(desc(user.createdAt))
    .limit(200);
  return rows.map((r) => ({
    ...r,
    role: r.role === "admin" ? "admin" : "user",
    exp: r.exp ?? 0,
    orderCount: Number(r.orderCount ?? 0),
  }));
}

export async function countAdmins(): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(user)
    .where(and(eq(user.role, "admin")));
  return row?.n ?? 0;
}

// Server-side gates: requireUser() and requirePermission() for every entry point.
import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/features/accounts/service";
import { auth } from "./auth";
import { can, type Action } from "./permissions";

export type CurrentUser = { id: string; name: string; email: string; role: Role };

/** Reads the session once per request. Returns null when signed out. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role } = session.user;
  return { id, name, email, role: role === "admin" ? "admin" : "user" };
});

/** Signed-out visitors go to /sign-in. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** Denied actions look like a missing page (friendly 404), never a hint that it exists. */
export async function requirePermission(action: Action): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, action)) notFound();
  return user;
}

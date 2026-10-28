// One map of role to allowed actions, plus the pure can() check.
import type { Role } from "@/features/accounts/service";

export const ACTIONS = [
  "order.create",
  "order.viewOwn",
  "creation.manage",
  "location.manage",
  "admin.dashboard",
  "admin.orders.manage",
  "admin.users.view",
  "admin.users.manageAdmins",
] as const;

export type Action = (typeof ACTIONS)[number];

const CUSTOMER: readonly Action[] = [
  "order.create",
  "order.viewOwn",
  "creation.manage",
  "location.manage",
];

export const PERMISSIONS: Record<Role, readonly Action[]> = {
  user: CUSTOMER,
  admin: ACTIONS,
};

/** `role` is null when signed out; unknown roles get nothing. */
export function can(role: string | null | undefined, action: Action): boolean {
  if (role !== "user" && role !== "admin") return false;
  return PERMISSIONS[role].includes(action);
}

// Pure account rules: admin emails, role changes, temporary passwords.
export type Role = "user" | "admin";

export const ROLE_LABEL: Record<Role, string> = { user: "Customer", admin: "Admin" };

/** Splits the ADMIN_EMAILS env value: comma-separated, trimmed, lowercased, no blanks. */
export function parseAdminEmails(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** A user whose email is listed gets `admin` at creation; everyone else is a customer. */
export function resolveRole(email: string, adminEmails: readonly string[]): Role {
  return adminEmails.includes(email.trim().toLowerCase()) ? "admin" : "user";
}

export type RoleChangeCheck = { allowed: true } | { allowed: false; reason: string };

/** No self-demotion, and never zero admins. Promotion is always allowed for admins. */
export function canChangeRole(
  actor: { id: string; role: Role },
  target: { id: string; role: Role },
  nextRole: Role,
  adminCount: number,
): RoleChangeCheck {
  if (actor.role !== "admin") return { allowed: false, reason: "Only admins can change roles" };
  if (target.role === nextRole) return { allowed: false, reason: "Nothing to change" };
  if (nextRole === "user") {
    if (actor.id === target.id) return { allowed: false, reason: "You can't remove yourself" };
    if (adminCount <= 1) return { allowed: false, reason: "At least one admin is required" };
  }
  return { allowed: true };
}

// Unambiguous characters (no 0/O, 1/l/I); no "#", quotes or spaces, so .env files stay safe.
export const TEMP_PASSWORD_CHARSET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@%*-_";
export const TEMP_PASSWORD_LENGTH = 16;

/** Random temporary password; `randomValues` is injectable for tests. */
export function generateTempPassword(
  randomValues: (n: number) => Uint32Array = (n) => crypto.getRandomValues(new Uint32Array(n)),
  length = TEMP_PASSWORD_LENGTH,
): string {
  if (length < 12) throw new Error("Temporary passwords are at least 12 characters");
  const values = randomValues(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += TEMP_PASSWORD_CHARSET[values[i]! % TEMP_PASSWORD_CHARSET.length];
  }
  return out;
}

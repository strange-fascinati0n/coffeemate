// Unit tests for admin emails, role changes and temporary passwords.
import { describe, expect, it } from "vitest";
import {
  canChangeRole,
  generateTempPassword,
  parseAdminEmails,
  resolveRole,
  TEMP_PASSWORD_CHARSET,
} from "./service";

describe("parseAdminEmails / resolveRole", () => {
  const list = parseAdminEmails(" Owner@Example.com , admin@coffeemate.dev,, ");

  it("trims, lowercases and drops blanks", () => {
    expect(list).toEqual(["owner@example.com", "admin@coffeemate.dev"]);
  });

  it("gives admin to listed emails in any case, with spaces", () => {
    expect(resolveRole("OWNER@example.COM ", list)).toBe("admin");
    expect(resolveRole("admin@coffeemate.dev", list)).toBe("admin");
  });

  it("gives everyone else the customer role", () => {
    expect(resolveRole("someone@example.com", list)).toBe("user");
    expect(resolveRole("owner@example.com", parseAdminEmails(undefined))).toBe("user");
  });
});

describe("canChangeRole", () => {
  const me = { id: "a", role: "admin" as const };
  const other = { id: "b", role: "admin" as const };
  const customer = { id: "c", role: "user" as const };

  it("lets an admin promote a customer", () => {
    expect(canChangeRole(me, customer, "admin", 1)).toEqual({ allowed: true });
  });

  it("lets an admin demote another admin when two or more exist", () => {
    expect(canChangeRole(me, other, "user", 2)).toEqual({ allowed: true });
  });

  it("blocks self-demotion", () => {
    expect(canChangeRole(me, me, "user", 3)).toEqual({
      allowed: false,
      reason: "You can't remove yourself",
    });
  });

  it("never leaves zero admins", () => {
    expect(canChangeRole(me, other, "user", 1)).toEqual({
      allowed: false,
      reason: "At least one admin is required",
    });
  });

  it("blocks customers from changing roles", () => {
    expect(canChangeRole(customer, other, "user", 2).allowed).toBe(false);
  });
});

describe("generateTempPassword", () => {
  it("is 16 characters from the unambiguous charset", () => {
    const pw = generateTempPassword();
    expect(pw).toHaveLength(16);
    for (const ch of pw) expect(TEMP_PASSWORD_CHARSET).toContain(ch);
  });

  it("never contains look-alike characters", () => {
    for (let i = 0; i < 50; i++) expect(generateTempPassword()).not.toMatch(/[0O1lI]/);
  });

  it("uses the injected random source deterministically", () => {
    const zeros = (n: number) => new Uint32Array(n);
    expect(generateTempPassword(zeros, 12)).toBe("A".repeat(12));
  });

  it("refuses lengths under 12", () => {
    expect(() => generateTempPassword(undefined, 8)).toThrow();
  });
});

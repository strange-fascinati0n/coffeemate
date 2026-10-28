// Role × action table: what each role may do, plus signed out.
import { describe, expect, it } from "vitest";
import { ACTIONS, can, type Action } from "./permissions";

type Row = [Action, { signedOut: boolean; user: boolean; admin: boolean }];

const table: Row[] = [
  ["order.create", { signedOut: false, user: true, admin: true }],
  ["order.viewOwn", { signedOut: false, user: true, admin: true }],
  ["creation.manage", { signedOut: false, user: true, admin: true }],
  ["location.manage", { signedOut: false, user: true, admin: true }],
  ["admin.dashboard", { signedOut: false, user: false, admin: true }],
  ["admin.orders.manage", { signedOut: false, user: false, admin: true }],
  ["admin.users.view", { signedOut: false, user: false, admin: true }],
  ["admin.users.manageAdmins", { signedOut: false, user: false, admin: true }],
];

describe("permissions", () => {
  it("covers every action exactly once", () => {
    expect(table.map(([a]) => a).sort()).toEqual([...ACTIONS].sort());
  });

  it.each(table)("%s", (action, expected) => {
    expect(can(null, action)).toBe(expected.signedOut);
    expect(can("user", action)).toBe(expected.user);
    expect(can("admin", action)).toBe(expected.admin);
  });

  it("denies unknown roles", () => {
    expect(can("superuser", "order.create")).toBe(false);
  });
});

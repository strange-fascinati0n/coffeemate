// Unit tests for the file-header rule.
import { describe, expect, it } from "vitest";
import { headerProblem } from "./check-headers";

describe("headerProblem", () => {
  it("accepts a short line comment", () => {
    expect(headerProblem("// Pure pricing rules for a drink recipe.\nexport {}")).toBeNull();
  });
  it("accepts block and yaml comments", () => {
    expect(headerProblem("/* Theme tokens. */\n:root{}")).toBeNull();
    expect(headerProblem("# CI: lint, typecheck, test, build.\non: push")).toBeNull();
  });
  it("rejects a missing comment", () => {
    expect(headerProblem('import x from "y";')).toMatch(/first line/);
  });
  it("rejects a header over 12 words", () => {
    expect(
      headerProblem("// one two three four five six seven eight nine ten eleven twelve thirteen"),
    ).toMatch(/13 words/);
  });
});

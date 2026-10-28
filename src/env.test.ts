// Unit tests for the env schema and its error message.
import { describe, expect, it } from "vitest";
import { describeEnvIssues, serverEnvSchema } from "./env.schema";

const valid = {
  DATABASE_URL: "postgresql://u:p@ep-x-pooler.ap-southeast-1.aws.neon.tech/neondb",
  BETTER_AUTH_SECRET: "x".repeat(43),
  ADMIN_EMAILS: "owner@example.com",
};

describe("serverEnvSchema", () => {
  it("accepts a complete environment", () => {
    expect(serverEnvSchema.safeParse(valid).success).toBe(true);
  });

  it("fails with a clear, value-free message when a variable is missing", () => {
    const missing: Partial<typeof valid> = { ...valid };
    delete missing.DATABASE_URL;
    const result = serverEnvSchema.safeParse(missing);
    expect(result.success).toBe(false);
    const message = describeEnvIssues(result.error!.issues);
    expect(message).toContain("DATABASE_URL");
    expect(message).toContain("Invalid or missing environment variables");
    expect(message).not.toContain("x".repeat(43));
  });

  it("rejects a short auth secret", () => {
    const result = serverEnvSchema.safeParse({ ...valid, BETTER_AUTH_SECRET: "short" });
    expect(describeEnvIssues(result.error!.issues)).toContain("BETTER_AUTH_SECRET");
  });
});

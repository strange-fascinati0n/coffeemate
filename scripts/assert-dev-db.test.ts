// Unit tests for the dev-database guard.
import { describe, expect, it } from "vitest";
import { checkDevDb } from "./assert-dev-db";

const devUrl =
  "postgresql://u:p@ep-delicate-cell-azj52afh-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb";
const prodUrl = "postgresql://u:p@ep-other-main-123-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb";
const base = { DEV_DATABASE_ENDPOINT: "ep-delicate-cell-azj52afh" };

describe("checkDevDb", () => {
  it("allows the dev branch, pooled or direct", () => {
    expect(checkDevDb({ ...base, DATABASE_URL: devUrl })).toEqual({ ok: true });
    expect(checkDevDb({ ...base, DATABASE_URL: devUrl.replace("-pooler", "") })).toEqual({
      ok: true,
    });
  });

  it("refuses a non-dev database", () => {
    expect(checkDevDb({ ...base, DATABASE_URL: prodUrl }).ok).toBe(false);
  });

  it("refuses when DEV_DATABASE_ENDPOINT is missing", () => {
    expect(checkDevDb({ DATABASE_URL: devUrl })).toMatchObject({
      ok: false,
      reason: expect.stringContaining("DEV_DATABASE_ENDPOINT"),
    });
  });

  it("refuses on Vercel", () => {
    expect(checkDevDb({ ...base, DATABASE_URL: devUrl, VERCEL: "1" }).ok).toBe(false);
    expect(checkDevDb({ ...base, DATABASE_URL: devUrl, VERCEL_ENV: "preview" }).ok).toBe(false);
  });

  it("refuses an invalid URL", () => {
    expect(checkDevDb({ ...base, DATABASE_URL: "not a url" }).ok).toBe(false);
  });
});

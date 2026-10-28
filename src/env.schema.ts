// Pure env-variable schema shared by the app, scripts and tests.
import { z } from "zod";

export const serverEnvShape = {
  DATABASE_URL: z.url({ error: "DATABASE_URL must be a Postgres connection URL" }),
  DATABASE_URL_UNPOOLED: z.url().optional(),
  DEV_DATABASE_ENDPOINT: z.string().optional(),
  BETTER_AUTH_SECRET: z
    .string({ error: "BETTER_AUTH_SECRET is required" })
    .min(32, { error: "BETTER_AUTH_SECRET must be at least 32 characters" }),
  BETTER_AUTH_URL: z.url().optional(),
  ADMIN_EMAILS: z
    .string({ error: "ADMIN_EMAILS is required" })
    .min(3, { error: "ADMIN_EMAILS must list at least one email" }),
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
  VERCEL_URL: z.string().optional(),
  VERCEL_BRANCH_URL: z.string().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
} as const;

export const serverEnvSchema = z.object(serverEnvShape);

type Issue = {
  path?: readonly (PropertyKey | { key: PropertyKey })[] | undefined;
  message: string;
};

/** Turns validation issues into one readable line per variable (names only, never values). */
export function describeEnvIssues(issues: readonly Issue[]): string {
  const lines = issues.map((issue) => {
    const name =
      issue.path?.map((p) => String(typeof p === "object" ? p.key : p)).join(".") || "(env)";
    return `  - ${name}: ${issue.message}`;
  });
  return `Invalid or missing environment variables:\n${lines.join("\n")}\nSee .env.example and docs/ops.md.`;
}

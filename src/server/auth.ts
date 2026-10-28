// Better Auth: email + password, admin roles, DB sessions, rate limits.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { env } from "@/env";
import { parseAdminEmails, resolveRole } from "@/features/accounts/service";
import { db } from "./db";
import * as schema from "./db/schema";

const adminEmails = parseAdminEmails(env.ADMIN_EMAILS);

/** Production uses BETTER_AUTH_URL; previews use their own deployment URL. */
function baseURL(): string | undefined {
  if (env.VERCEL_ENV === "preview" && env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return env.BETTER_AUTH_URL;
}

function trustedOrigins(): string[] {
  const origins = [env.BETTER_AUTH_URL];
  for (const host of [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (host) origins.push(`https://${host}`);
  }
  return origins.filter((o): o is string => !!o);
}

export const auth = betterAuth({
  appName: "CoffeeMate",
  baseURL: baseURL(),
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: trustedOrigins(),
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },
  advanced: {
    database: { generateId: "uuid" },
  },
  // Better Auth logs emails at info level; keep personal data out of logs.
  logger: { level: "warn" },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          // Admins creating admins pass role "admin"; everyone else is resolved from ADMIN_EMAILS.
          data: {
            ...user,
            role:
              (user as { role?: string }).role === "admin"
                ? "admin"
                : resolveRole(user.email, adminEmails),
          },
        }),
      },
    },
  },
  plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] }), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;

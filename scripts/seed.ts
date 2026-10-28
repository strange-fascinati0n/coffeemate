// Dev-only seed: test accounts (and sample data) on the Neon dev branch.
import "./load-env";
import { readFileSync, writeFileSync } from "node:fs";
import { assertDevDb } from "./assert-dev-db";

assertDevDb();

type SeedAccount = { emailVar: string; passwordVar: string; email: string; name: string };

const ACCOUNTS: SeedAccount[] = [
  {
    emailVar: "SEED_ADMIN_EMAIL",
    passwordVar: "SEED_ADMIN_PASSWORD",
    email: "admin@coffeemate.dev",
    name: "Andrea Admin",
  },
  {
    emailVar: "SEED_STAFF_EMAIL",
    passwordVar: "SEED_STAFF_PASSWORD",
    email: "customer1@coffeemate.dev",
    name: "Carlo Customer",
  },
  {
    emailVar: "SEED_CUSTOMER2_EMAIL",
    passwordVar: "SEED_CUSTOMER2_PASSWORD",
    email: "customer2@coffeemate.dev",
    name: "Bea Barista-fan",
  },
];

const RESET = process.argv.includes("--reset-passwords");

/** Rewrites the seed block in .env.local (the script reads it; nobody prints it). */
function saveSeedCredentials(values: Record<string, string>) {
  const names = new Set(ACCOUNTS.flatMap((a) => [a.emailVar, a.passwordVar]));
  const kept = readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter(
      (line) =>
        !names.has(line.split("=")[0]!.trim()) && line !== "# Dev seed accounts (pnpm db:seed)",
    );
  while (kept.length && kept[kept.length - 1] === "") kept.pop();
  const block = Object.entries(values).map(([k, v]) => `${k}="${v}"`);
  writeFileSync(
    ".env.local",
    `${kept.join("\n")}\n\n# Dev seed accounts (pnpm db:seed)\n${block.join("\n")}\n`,
  );
}

async function main() {
  const { auth } = await import("../src/server/auth");
  const { db } = await import("../src/server/db");
  const { user } = await import("../src/server/db/schema");
  const { generateTempPassword } = await import("../src/features/accounts/service");
  const { eq } = await import("drizzle-orm");
  const ctx = await auth.$context;

  const credentials: Record<string, string> = {};
  const userIds: Record<string, string> = {};
  let changed = false;

  for (const account of ACCOUNTS) {
    const email = process.env[account.emailVar] ?? account.email;
    let password = RESET ? undefined : process.env[account.passwordVar];
    if (!password) {
      password = generateTempPassword();
      changed = true;
    }
    credentials[account.emailVar] = email;
    credentials[account.passwordVar] = password;

    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
    if (existing) {
      userIds[email] = existing.id;
      if (RESET || !process.env[account.passwordVar]) {
        await ctx.internalAdapter.updatePassword(existing.id, await ctx.password.hash(password));
        console.log(`reset    ${email}`);
      } else {
        console.log(`exists   ${email}`);
      }
      continue;
    }
    const created = await auth.api.signUpEmail({ body: { name: account.name, email, password } });
    userIds[email] = created.user.id;
    console.log(`created  ${email}`);
  }

  if (changed) {
    saveSeedCredentials(credentials);
    console.log("Saved seed credentials to .env.local (not printed).");
  }

  const { seedSampleData } = await import("./seed-data");
  await seedSampleData(db, userIds);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Seed failed:", error instanceof Error ? error.message : "unknown error");
    process.exit(1);
  });

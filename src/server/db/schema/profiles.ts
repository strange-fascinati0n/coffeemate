// Per-user game profile: EXP, cached wallet balances, onboarding state.
import { sql } from "drizzle-orm";
import { check, integer, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const WELCOME_BEANS = 100;
export const WELCOME_COINS_CENTAVOS = 100_000;

export const profiles = pgTable(
  "profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    exp: integer("exp").notNull().default(0),
    beans: integer("beans").notNull().default(WELCOME_BEANS),
    coinsCentavos: integer("coins_centavos").notNull().default(WELCOME_COINS_CENTAVOS),
    onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("profiles_exp_nonnegative", sql`${t.exp} >= 0`),
    check("profiles_beans_nonnegative", sql`${t.beans} >= 0`),
    check("profiles_coins_nonnegative", sql`${t.coinsCentavos} >= 0`),
  ],
);

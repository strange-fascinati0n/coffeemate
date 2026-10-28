// Append-only wallet ledger (Beans, CoffeeCoins) and badge unlocks.
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const LEDGER_REASONS = ["welcome", "order_earn", "order_spend", "topup_demo"] as const;
export type LedgerReason = (typeof LEDGER_REASONS)[number];
export type Currency = "beans" | "coins";

export const walletLedger = pgTable(
  "wallet_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    currency: text("currency").$type<Currency>().notNull(),
    /** Beans: whole beans. Coins: centavos. */
    delta: integer("delta").notNull(),
    reason: text("reason").$type<LedgerReason>().notNull(),
    orderId: uuid("order_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("wallet_ledger_user_created_idx").on(t.userId, t.createdAt),
    check("wallet_ledger_currency_check", sql`${t.currency} in ('beans', 'coins')`),
    check("wallet_ledger_delta_nonzero", sql`${t.delta} <> 0`),
  ],
);

export const userBadges = pgTable(
  "user_badges",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    badgeKey: text("badge_key").notNull(),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeKey] })],
);

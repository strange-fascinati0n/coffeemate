// Saved custom drinks ("My Barista Creations"), archived not deleted.
import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { Recipe } from "@/features/builder/catalog";
import { user } from "./auth";

export const creations = pgTable(
  "creations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    iconKey: text("icon_key").notNull(),
    recipe: jsonb("recipe").$type<Recipe>().notNull(),
    recipeHash: text("recipe_hash").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("creations_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("creations_user_hash_active")
      .on(t.userId, t.recipeHash)
      .where(sql`${t.archivedAt} is null`),
  ],
);

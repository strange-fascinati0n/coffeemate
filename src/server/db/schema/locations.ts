// Saved delivery addresses (archived, never deleted).
import { sql } from "drizzle-orm";
import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export type LocationLabel = "home" | "office" | "campus" | "other";

export const savedLocations = pgTable(
  "saved_locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").$type<LocationLabel>().notNull(),
    name: text("name").notNull(),
    addressLine: text("address_line").notNull(),
    barangay: text("barangay").notNull(),
    city: text("city").notNull(),
    landmark: text("landmark"),
    isDefault: boolean("is_default").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("saved_locations_user_idx").on(t.userId),
    // One default per user among active addresses.
    uniqueIndex("saved_locations_one_default")
      .on(t.userId)
      .where(sql`${t.isDefault} and ${t.archivedAt} is null`),
  ],
);

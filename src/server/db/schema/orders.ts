// Orders, their drinks and one row per non-zero ingredient.
import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { Recipe } from "@/features/builder/catalog";
import type { Taste } from "@/features/builder/taste";
import { user } from "./auth";

export type OrderStatus = "placed" | "brewing" | "ready" | "out_for_delivery" | "completed";
export type Fulfilment = "pickup" | "delivery";
export type PaymentMethod = "gcash_demo" | "maya_demo" | "coins" | "beans_only";

export const orderCodeSeq = pgSequence("order_code_seq", { startWith: 1 });

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Human code CM-0001, from a sequence; never changes (guarded by a trigger). */
    code: text("code")
      .notNull()
      .unique()
      .default(sql`'CM-' || lpad(nextval('order_code_seq')::text, 4, '0')`),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    status: text("status").$type<OrderStatus>().notNull().default("placed"),
    fulfilment: text("fulfilment").$type<Fulfilment>().notNull(),
    branchId: text("branch_id"),
    deliveryLabel: text("delivery_label"),
    deliveryName: text("delivery_name"),
    deliveryAddressLine: text("delivery_address_line"),
    deliveryBarangay: text("delivery_barangay"),
    deliveryCity: text("delivery_city"),
    deliveryLandmark: text("delivery_landmark"),
    pickupCode: text("pickup_code").notNull().unique(),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    itemsSubtotalCentavos: integer("items_subtotal_centavos").notNull(),
    levelDiscountCentavos: integer("level_discount_centavos").notNull().default(0),
    deliveryFeeCentavos: integer("delivery_fee_centavos").notNull().default(0),
    totalCentavos: integer("total_centavos").notNull(),
    vatableSalesCentavos: integer("vatable_sales_centavos").notNull(),
    vatCentavos: integer("vat_centavos").notNull(),
    beansApplied: integer("beans_applied").notNull().default(0),
    amountDueCentavos: integer("amount_due_centavos").notNull(),
    paymentMethod: text("payment_method").$type<PaymentMethod>().notNull(),
    maskedPhone: text("masked_phone"),
    expEarned: integer("exp_earned").notNull().default(0),
    beansEarned: integer("beans_earned").notNull().default(0),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("orders_user_created_idx").on(t.userId, t.createdAt),
    index("orders_status_idx").on(t.status),
    index("orders_created_idx").on(t.createdAt),
    check(
      "orders_status_check",
      sql`${t.status} in ('placed', 'brewing', 'ready', 'out_for_delivery', 'completed')`,
    ),
    check("orders_fulfilment_check", sql`${t.fulfilment} in ('pickup', 'delivery')`),
    check(
      "orders_payment_check",
      sql`${t.paymentMethod} in ('gcash_demo', 'maya_demo', 'coins', 'beans_only')`,
    ),
    check("orders_money_nonnegative", sql`${t.totalCentavos} >= 0 and ${t.amountDueCentavos} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceCentavos: integer("unit_price_centavos").notNull(),
    recipe: jsonb("recipe").$type<Recipe>().notNull(),
    kcal: integer("kcal").notNull(),
    carbs: doublePrecision("carbs").notNull(),
    fat: doublePrecision("fat").notNull(),
    protein: doublePrecision("protein").notNull(),
    sugar: doublePrecision("sugar").notNull(),
    caffeine: integer("caffeine").notNull(),
    taste: jsonb("taste").$type<Taste>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    check("order_items_quantity_check", sql`${t.quantity} between 1 and 10`),
  ],
);

export type IngredientGroupDb = "base" | "water" | "dairy" | "syrup" | "foam" | "topping";

export const orderItemIngredients = pgTable(
  "order_item_ingredients",
  {
    orderItemId: uuid("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    group: text("group").$type<IngredientGroupDb>().notNull(),
    ingredientKey: text("ingredient_key").notNull(),
    amount: integer("amount").notNull(),
    unit: text("unit").$type<"ml" | "g" | "dash">().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.orderItemId, t.group, t.ingredientKey] }),
    index("order_item_ingredients_key_idx").on(t.group, t.ingredientKey),
  ],
);

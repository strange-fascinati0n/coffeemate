CREATE SEQUENCE "public"."order_code_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "order_item_ingredients" (
	"order_item_id" uuid NOT NULL,
	"group" text NOT NULL,
	"ingredient_key" text NOT NULL,
	"amount" integer NOT NULL,
	"unit" text NOT NULL,
	CONSTRAINT "order_item_ingredients_order_item_id_group_ingredient_key_pk" PRIMARY KEY("order_item_id","group","ingredient_key")
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"name" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price_centavos" integer NOT NULL,
	"recipe" jsonb NOT NULL,
	"kcal" integer NOT NULL,
	"carbs" double precision NOT NULL,
	"fat" double precision NOT NULL,
	"protein" double precision NOT NULL,
	"sugar" double precision NOT NULL,
	"caffeine" integer NOT NULL,
	"taste" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_items_quantity_check" CHECK ("order_items"."quantity" between 1 and 10)
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT 'CM-' || lpad(nextval('order_code_seq')::text, 4, '0') NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'placed' NOT NULL,
	"fulfilment" text NOT NULL,
	"branch_id" text,
	"delivery_label" text,
	"delivery_name" text,
	"delivery_address_line" text,
	"delivery_barangay" text,
	"delivery_city" text,
	"delivery_landmark" text,
	"pickup_code" text NOT NULL,
	"scheduled_for" timestamp with time zone,
	"items_subtotal_centavos" integer NOT NULL,
	"level_discount_centavos" integer DEFAULT 0 NOT NULL,
	"delivery_fee_centavos" integer DEFAULT 0 NOT NULL,
	"total_centavos" integer NOT NULL,
	"vatable_sales_centavos" integer NOT NULL,
	"vat_centavos" integer NOT NULL,
	"beans_applied" integer DEFAULT 0 NOT NULL,
	"amount_due_centavos" integer NOT NULL,
	"payment_method" text NOT NULL,
	"masked_phone" text,
	"exp_earned" integer DEFAULT 0 NOT NULL,
	"beans_earned" integer DEFAULT 0 NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_code_unique" UNIQUE("code"),
	CONSTRAINT "orders_pickup_code_unique" UNIQUE("pickup_code"),
	CONSTRAINT "orders_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "orders_status_check" CHECK ("orders"."status" in ('placed', 'brewing', 'ready', 'out_for_delivery', 'completed')),
	CONSTRAINT "orders_fulfilment_check" CHECK ("orders"."fulfilment" in ('pickup', 'delivery')),
	CONSTRAINT "orders_payment_check" CHECK ("orders"."payment_method" in ('gcash_demo', 'maya_demo', 'coins', 'beans_only')),
	CONSTRAINT "orders_money_nonnegative" CHECK ("orders"."total_centavos" >= 0 and "orders"."amount_due_centavos" >= 0)
);
--> statement-breakpoint
ALTER TABLE "order_item_ingredients" ADD CONSTRAINT "order_item_ingredients_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_item_ingredients_key_idx" ON "order_item_ingredients" USING btree ("group","ingredient_key");--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "orders_user_created_idx" ON "orders" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "orders_created_idx" ON "orders" USING btree ("created_at");
-- Order codes (CM-0001) and pick-up codes never change once issued.
CREATE OR REPLACE FUNCTION coffeemate_lock_order_codes() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."code" IS DISTINCT FROM OLD."code" OR NEW."pickup_code" IS DISTINCT FROM OLD."pickup_code" THEN
    RAISE EXCEPTION 'order codes are locked';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "orders_lock_codes"
BEFORE UPDATE ON "orders"
FOR EACH ROW EXECUTE FUNCTION coffeemate_lock_order_codes();
--> statement-breakpoint
ALTER TABLE "wallet_ledger" ADD CONSTRAINT "wallet_ledger_order_id_orders_id_fk"
  FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null;

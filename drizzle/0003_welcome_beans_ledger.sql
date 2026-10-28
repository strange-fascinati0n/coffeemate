-- New users also get the welcome-Beans ledger row in the same transaction.
-- Existing users are not backfilled (no data change).
CREATE OR REPLACE FUNCTION coffeemate_create_profile() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "profiles" ("user_id") VALUES (NEW."id") ON CONFLICT DO NOTHING;
  INSERT INTO "wallet_ledger" ("user_id", "currency", "delta", "reason")
    SELECT NEW."id", 'beans', p."beans", 'welcome' FROM "profiles" p
    WHERE p."user_id" = NEW."id" AND p."beans" > 0;
  RETURN NEW;
END;
$$;

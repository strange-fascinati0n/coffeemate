-- Create the game profile in the same transaction as every new user row.
CREATE OR REPLACE FUNCTION coffeemate_create_profile() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "profiles" ("user_id") VALUES (NEW."id") ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "user_create_profile"
AFTER INSERT ON "user"
FOR EACH ROW EXECUTE FUNCTION coffeemate_create_profile();

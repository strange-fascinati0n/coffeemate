---
paths:
  - "src/server/db/**"
  - "drizzle/**"
  - "**/queries.ts"
  - "drizzle.config.ts"
---

# Database rules

## Changing the schema

1. Edit `src/server/db/schema/*.ts`.
2. `pnpm db:generate`, then **read the generated SQL** in `drizzle/`.
3. Confirm it is additive (new tables, new nullable or defaulted columns, new indexes). If it renames, drops or retypes anything, stop and propose an expand-then-contract plan instead.
4. `pnpm db:migrate`. It only runs against the Neon `dev` branch (guarded by `scripts/check-dev-db.ts`).
5. Never `drizzle-kit push`. Never edit a migration that has been applied.

Production migrates only through Vercel's build (`pnpm db:migrate:deploy && pnpm build`, using `DATABASE_URL_UNPOOLED`). A migration that backfills or changes existing data takes the preview path (CLAUDE.md, Ship).

## Conventions

- Table names: snake_case plural (`orders`, `order_items`); Better Auth's own tables keep its names (`user`, `session`, `account`, `verification`, `rate_limit`).
- Keys: `uuid` primary keys (`defaultRandom()`), except Better Auth tables, which use text ids.
- Money: integer centavos (`..._centavos`). Times: `timestamptz` (`withTimezone: true`), UTC.
- Every table has `created_at`; mutable tables also have `updated_at` (`$onUpdate`).
- Archive pattern: `archived_at timestamptz null`; "active" means `archived_at is null`. Uniqueness among active rows uses a partial unique index.
- Human codes (`CM-0001`) are separate columns from a Postgres sequence and never change.
- Queries live in `features/<x>/queries.ts`; they take the user id from `requireUser()`, never from the client.

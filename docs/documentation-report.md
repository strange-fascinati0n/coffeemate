# CoffeeMate: documentation report

A guide for anyone joining the project: what it is, how it is built, how we work on it and what is still open.

## 1. Overview

CoffeeMate is a coffee-ordering webapp for the NYHA Junior Dev hackathon. Customers build a drink on a playable Barista Table (a coffee machine with a bean hopper and push buttons, drag-and-pour from a ring of ingredients around a live cup) or in a precise slider Lab, with live price, nutrition and taste feedback, check out for pick-up or delivery with simulated Philippine e-wallets, and earn EXP, Coffee Beans and badges. Admins run an orders queue and a business dashboard. Production: https://coffeemate-orcin.vercel.app.

The full product brief, roadmap and the reference tables that drive the code (prices, add-on rates, slider rules, levels, badges, checkout rules) are in [plan.md](plan.md). The README gives a feature tour for users.

## 2. Architecture

| Layer         | Choice                                                     | Why                                                                                    |
| ------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Web framework | Next.js 16 App Router, TypeScript strict                   | Server Components for pages, Server Actions for mutations, one codebase                |
| Hosting       | Vercel, Singapore (`sin1`)                                 | Closest region to Manila; Git-driven deploys and previews                              |
| Database      | Neon Postgres (AWS Singapore) via Drizzle ORM and `pg`     | Real SQL for the dashboard; database branch per preview; a `dev` branch for local work |
| Auth          | Better Auth (email + password, admin plugin)               | Sessions in our database, roles, rate limiting, no external identity service           |
| UI            | Tailwind CSS v4, shadcn/ui, next-themes, Sonner            | Accessible primitives, theme tokens in one CSS file                                    |
| Validation    | Zod (shared by forms and the server), `@t3-oss/env-nextjs` | One schema per boundary                                                                |

**Code organisation.** `src/app` only holds routes. Each feature lives in `src/features/<feature>` with:

- `service.ts`: pure business rules (no database, no React), unit tested.
- `schema.ts`: Zod schemas shared by the form and the server action.
- `queries.ts`: reads for that feature (server only).
- `actions.ts`: Server Actions. Each one starts with `requirePermission()`, validates with Zod, calls the pure rules, and writes in a transaction.
- `components/`: the screens' building blocks.

The **engines** (`features/builder/pricing.ts`, `nutrition.ts`, `taste.ts`, `recipe.ts`, `lib/vat.ts`) are pure functions used in the browser for live feedback **and** on the server, which recomputes every price, macro and taste value from the stored recipe. The client never sends a price.

**The builder.** `features/builder/station.ts` holds the Barista Table rules as pure functions: `canAdd()` decides whether an add is allowed and what the speech bubble says, `nextAmount()` the next amount, `hopperCheck()` the pantry, and `machineStatus()` the machine display. Station, Lab and Review share one recipe store with gesture-grouped undo (`useRecipeHistory`), so no amount lives in two places. Drag and hold-to-pour use Pointer Events (not HTML5 drag-and-drop) so touch works; pour steps come from elapsed time.

**Data.** Money is integer centavos (VAT-inclusive), times are UTC in the database and Asia/Manila on screen, keys are UUIDs, human order codes (`CM-0001`) come from a Postgres sequence and are locked by a trigger, and nothing is hard-deleted (archive columns). Every order stores one row per non-zero ingredient so the dashboard can aggregate with plain SQL. See the data model table in the README.

**Security.** A single permission map (`src/server/permissions.ts`) and `requireUser()` / `requirePermission()` (`src/server/authz.ts`) on every protected page, action and route; `proxy.ts` only redirects signed-out visitors. Wallet balances change only together with their ledger row in one transaction, guarded so they never go below zero (plus CHECK constraints). No personal data in logs (Better Auth's logger is set to `warn`). Security headers forbid framing in production.

## 3. Setting up and contributing

Setup, scripts and env var names are in the README ("Local setup") and [CONTRIBUTING.md](../CONTRIBUTING.md). In short: Node 24 and pnpm, `vercel env pull` for the **dev** database only, `pnpm db:migrate && pnpm db:seed`, `pnpm dev`.

Two safety nets protect real data:

- `pnpm db:migrate` and `pnpm db:seed` refuse unless `DATABASE_URL` is the Neon dev branch (the endpoint must match `DEV_DATABASE_ENDPOINT`) and refuse to run on Vercel.
- Production schema changes happen only in Vercel's build (`pnpm db:migrate:deploy`).

## 4. Workflow

- **Branches:** `feat/<slug>`, `fix/<slug>`, `docs/<slug>`, `chore/<slug>`; short-lived, one plan item each.
- **Commits:** Conventional Commits with feature scopes (`feat(checkout): …`). Husky + lint-staged run ESLint and Prettier on staged files.
- **Checks before shipping:** `pnpm check` after each slice (ESLint, a file-header rule that every source file starts with a short purpose comment, TypeScript, unit tests); `pnpm verify` (check + production build) once before pushing.
- **CI:** GitHub Actions repeats lint, typecheck, tests and build on every push and pull request, with a frozen lockfile and no secrets. Dependabot proposes grouped weekly updates.
- **Pull requests:** the template asks what and why, how it was checked (including the 390 px / desktop / dark-mode look check for screen changes) and whether a migration is additive.
- **Ship:** until launch, `main` deploys straight to production after `pnpm verify`; risky changes (data-changing migrations, auth, money, env vars) take the preview path first. Full runbook in [ops.md](ops.md).
- **Database changes:** edit the schema → `pnpm db:generate` → read the SQL → additive only → `pnpm db:migrate` on dev. Never `drizzle-kit push`, never edit an applied migration; non-additive changes use expand-then-contract.

## 5. Testing strategy

Unit tests only, for pure functions where a mistake is costly (about 215 tests across 19 files):

- **Money:** preset defaults price at their list price; delta pricing both ways; the 60% floor; half-up peso rounding; premium fees; the milk-swap example; VAT examples; checkout totals with level perk, delivery fee, the Beans cap and 10-Bean steps.
- **Rules:** recipe validation (capacity, increments, maximums, the "Pour your base first." sequence rule, level locks), Barista Table rules (every refusal message, pour bounds, hopper checks, the machine display), recipe hash stability, badges, levels and EXP.
- **Time:** pick-up ETA rounding and slots across Manila midnight; dashboard day and hour buckets; date formats.
- **Codes and wording:** `CM-0001` codes, pick-up codes, status flow per fulfilment and the exact customer and admin wording.
- **Access and safety:** the role × action permission table, the `ADMIN_EMAILS` rule, self-demotion and last-admin rules, the env schema, the dev-database guard.

No browser, database or network in tests; screens are checked by hand at 390 px and desktop width in both themes.

## 6. Key decisions

Every decision, its value and who made it (owner or default) is in [decisions.md](decisions.md). The ones a newcomer should know:

- Prices are VAT-inclusive; VAT is computed before Beans because Beans are a payment (decisions 10–11).
- Better Auth runs "after create" hooks after its transaction, so a Postgres trigger creates the profile in the same transaction as the user (30).
- Cache Components is off: almost every screen is per-user (25).
- The production domain is `coffeemate-orcin.vercel.app` because `coffeemate.vercel.app` was taken (19).
- A dev-only sign-in route and dev-only same-origin framing exist for look checks (41, 47); both are disabled outside `next dev`.

## 7. Risks and limits

| Risk / limit                                                                                            | Mitigation or plan                                                                      |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Open sign-up without email verification: the first account with an `ADMIN_EMAILS` address becomes admin | The owner registered immediately after the first deploy; add verification before launch |
| Demo payments only                                                                                      | Clearly labelled "Demo, no real payment"; a real gateway is post-MVP                    |
| Neon free compute can run out                                                                           | `/api/health` reports it; the upgrade path is in ops.md                                 |
| Prices and add-on rates are partly estimates                                                            | Sources per price in pricing.md                                                         |
| No backups beyond Neon's restore window                                                                 | Nightly `pg_dump` plan in ops.md                                                        |
| Tray stored per browser                                                                                 | Acceptable for the demo; server-side carts later                                        |
| Touch gestures were tested with simulated pointer events, not a real phone                              | The owner checks on a phone (drag from the ring, hold to brew, long-press menu)         |
| Test data on production until launch                                                                    | Wiped at launch (ops.md "At launch")                                                    |

## 8. Future work

From the roadmap: a real payment gateway, real SMS/email OTP, Senior/PWD discounts, an admin-editable catalog and prices, order cancellation and refunds, push notifications, backups, and end-to-end browser tests. At launch, the default ship path flips to preview first.

# CoffeeMate

**Build your own coffee like a game, then pick it up or have it delivered.**

CoffeeMate is a coffee-ordering webapp where you assemble a drink step by step in a real barista sequence and watch the cup fill up, with the price, nutrition and taste profile updating live. You check out for pick-up or delivery with simulated Philippine e-wallets, earn EXP and Coffee Beans, unlock badges, save your recipes and share a picture of the finished drink. Admins get an orders queue and a business dashboard.

It is a solo entry to the **NYHA Junior Dev hackathon** (one week, any AI tool). The brief: _"Build a coffee-ordering webapp where customers make their own coffee online, like a game, then have it served or delivered. Elevate the coffee experience."_

- Live: https://coffeemate-orcin.vercel.app
- Plan and architecture: [docs/plan.md](docs/plan.md) · Documentation report: [docs/documentation-report.md](docs/documentation-report.md) · AI usage: [docs/ai-usage.md](docs/ai-usage.md)

> All payments are simulated. **Demo, no real payment.** No SMS is sent and no money moves.

## Who it is for

| Persona                  | What they do in CoffeeMate                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Students**             | Build a ₱150 oat-milk iced latte, watch sugar and calories, chase EXP, pay part of the bill with Coffee Beans.         |
| **White-collar workers** | Re-order "the usual" from Home in one tap, schedule a pick-up slot, pay in two taps.                                   |
| **Novelty drinkers**     | Mix five syrups, layer foams and toppings, read the taste radar, save "Pumpkin Cloud" and share its picture.           |
| **Admin**                | Advance orders through the queue, see who signed up, and read revenue, VAT, peak hours, cities, top toppings and more. |

## Feature tour

### The Barista Builder (`/build`)

A playable **Barista Table** (Station tab) with a **Barista Lab** (precise sliders) on the same recipe, then a Review screen. On the Station you pick a drink from the menu board, drag beans or tea from the pantry into the coffee machine's glass hopper, then tap or hold its round Hot water and Brew buttons (the machine's display says what it needs: "Load the hopper", "Ready · Espresso", "Pouring espresso…", "Base done ✓"), then drag milk, syrups, foams and toppings from the ring around the cup into it (hold over it to keep pouring); the four corners switch the category. Each item shows its category mark and an ingredient badge. Undo goes back 20 gestures. A stage rail shows Drink → Extraction → Milk → Flavour → Toppings.

1. **Drink**: 29 presets in five tabs (Coffee, Decaf, Tea, Non-Caffeinated, Cold Drinks); `?base=` starts with the classic recipe, otherwise the cup starts empty ("Use classic recipe" fills it).
2. **Extraction**: hot water and the concentrate, after the right ingredient is in the hopper (espresso shown as shots: "1 shot = 30 ml").
3. **Milk**: whole, oat, almond (unsweetened), soy, condensed and coconut milk.
4. **Flavour**: vanilla, hazelnut, caramel, brown sugar and seasonal Pumpkin Spice syrups.
5. **Foam & Toppings**: shakers, cans and jars (cold foam, espresso foam, cinnamon, cocoa, drizzles, whipped cream, boba, chocolate chips…).

Rules the builder (and the server) enforce:

- The base comes first: **at least 60 ml of water + concentrate**, and 30 ml of concentrate for espresso and matcha. Before that, add-ons are refused with a speech bubble ("Brew your base first!", "Almost there…"); the Lab greys them out ("Pour your base first."). Serve stays disabled until then.
- Milk, syrups, foam and toppings are optional.
- The cup holds **480 ml** of liquid (foams and toppings don't count). At 480 ml the bar turns terracotta: "Cup is full".
- Increments and limits per ingredient (for example syrups in 5 ml steps, at most 30 ml each and 60 ml together).
- Changing the base after edits asks first: "Changing the base resets your recipe. Continue?"
- Level-locked items show a lock ("Unlocks at Level 3"); premium toppings show "+₱20 flat".

The live **cup** is a hand-drawn SVG with layers from the bottom up (base, dairy, syrup, foam, toppings) and a CSS pour animation. Always visible: the capacity bar, the price ("₱153.00 incl. 12% VAT"), the **macro panel** and the **taste radar**. On phones a one-line summary opens a bottom sheet (it opens by itself once).

### Macros (nutrition engine)

Every ingredient carries per-unit kcal, carbs, fat, protein, sugar and caffeine based on USDA FoodData Central (espresso 2.1 mg/ml caffeine, decaf 0.1, cold brew 1.0, matcha 0.6, teas 0.15–0.4, herbal and chocolate 0). Shown as "Estimated": kcal whole, grams to one decimal, caffeine whole mg.

### Pricing and VAT

Preset prices are VAT-inclusive pesos modelled on The Coffee Bean & Tea Leaf Philippines. Changes from the default are priced with add-on rates in both directions:

```
price = max(round(60% × preset), preset + Σ rate × (amount − default)) → nearest peso → + premium fees
```

**Worked example:** Cafe Latte, ₱153 (60 ml espresso + 210 ml whole milk). Swap the milk for 210 ml oat milk: 153 + 210 × (₱0.40 − ₱0.15) = ₱205.50 → **₱206.00**. With pick-up the total is ₱206.00, of which **VATable sales ₱183.93 and VAT 12% ₱22.07** (VAT = total × 12/112, rounded half up). VAT is computed on the sale total (after the level perk, plus any delivery fee) **before** Coffee Beans, because Beans are a payment, not a discount.

Sources per price ("list" in-store vs "est" = delivery price ÷ 1.25) are in [docs/pricing.md](docs/pricing.md).

### Taste radar

Four axes, 0–100: **Boldness / Bitterness, Sweetness, Creaminess, Spice / Aroma**. Each ingredient adds a fixed amount per unit (water dilutes boldness, dairy adds creaminess, syrups add sweetness, cinnamon, nutmeg, chai and Pumpkin Spice add spice). Hand-rolled SVG with a CSS `clip-path` transition, no chart library.

### Gamification

| Level | EXP  | Title             | Unlock                                      |
| ----- | ---- | ----------------- | ------------------------------------------- |
| 1     | 0    | Home Brewer       |                                             |
| 2     | 100  | Kitchen Brewer    |                                             |
| 3     | 250  | Café Regular      | Maple Drizzle                               |
| 4     | 450  | Latte Learner     |                                             |
| 5     | 700  | Artisan Barista   | 3% off drinks                               |
| 6     | 1000 | Roast Whisperer   |                                             |
| 7     | 1350 | Flavor Alchemist  | Pumpkin Cream Foam                          |
| 8     | 1750 | Crema Crafter     |                                             |
| 9     | 2200 | Head Barista      |                                             |
| 10    | 2700 | Coffee Mastermind | 7% off drinks, gold cup rim on share images |

| Earn / spend | Rule                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| EXP          | +50 per drink ordered, +1 per ₱10 of the order total; +25 the first time you save a new recipe           |
| Coffee Beans | 100 on sign-up; earn 1 per ₱10 paid; 1 Bean = ₱0.50; cover at most half the amount due, in 10-Bean steps |
| CoffeeCoins  | ₱1,000.00 mock wallet; "Demo top-up" adds ₱500.00 (demo wallet, not real money)                          |

| Badge            | How to get it                                      |
| ---------------- | -------------------------------------------------- |
| The Mad Chemist  | One drink with all 5 syrups (≥ 5 ml each)          |
| Autumn Purist    | Pumpkin Spice syrup and a dash of cinnamon         |
| Keto King        | Order a drink with 0.0 g sugar and at least 120 ml |
| First Sip        | Your first order                                   |
| Bean Counter     | Spend Beans for the first time                     |
| Recipe Collector | Save 5 creations                                   |

Wallet changes are written to an append-only ledger; balances never go below zero.

### Checkout and simulated payments (`/tray`, `/checkout`)

- **Pick-up** at one of four demo branches (Makati, BGC, Quezon City, Manila), ready in 5 + 2 minutes per drink (rounded up to 5 minutes, Asia/Manila), or **scheduled** in 15-minute slots up to 3 hours ahead.
- **Delivery** to a saved address (Home / Office / Campus-Dorm / Other, max 8) for a flat ₱59.00. Orders keep a snapshot of the address.
- **Payment:** GCash (demo) or Maya (demo) with a PH mobile number and an on-screen OTP ("Demo OTP: 123456"; three wrong tries restart), CoffeeCoins, or Beans plus either. Only the last four digits of the number are stored.
- The server re-validates and **re-prices every drink**, refuses the order if the total changed, and writes the order, its drinks, one row per ingredient, ledger rows, EXP, Beans and badges in **one transaction**. A double tap returns the same order (idempotency key).

### Orders and receipt (`/orders`)

A live tracking page with a 4-step progress bar (checks again every 15 seconds while the tab is visible) and a stylised **receipt** with the items and short recipes, subtotal, level perk, delivery fee, "VATable sales / VAT 12%", payment, macros, EXP and Beans earned, level progress and a **pick-up QR code** (`coffeemate:order:<code>:<pickupCode>`). "Save image" downloads a PNG; "Share" appears only where the browser can share files.

| Status                   | Pick-up             | Delivery            |
| ------------------------ | ------------------- | ------------------- |
| placed                   | Order placed        | Order placed        |
| brewing                  | Brewing your drinks | Brewing your drinks |
| ready / out_for_delivery | Ready for pick-up   | On the way          |
| completed                | Picked up           | Delivered           |

### My Barista Creations and the share image (`/creations`)

Save any drink with a name (up to 30 characters) and one of 12 icons, then **Reorder** in one tap, rename, change the icon, archive, or **share a picture**. The share image is drawn in the browser on a 1080 × 1350 canvas: a free-licence photo of a café table, the same SVG cup with a soft shadow, the drink name, a four-bar taste strip and "Made with CoffeeMate" (gold rim at Level 10). If a saved drink uses something the catalog no longer has, Reorder opens the builder with the parts that still work.

### Onboarding, Home and theme

A 4-slide intro after the first sign-in (builder, live stats, rewards, autumn specials) with Skip, dots and arrow keys; "Replay intro" lives on the Me tab. Home greets you, shows your level, a big "Build a drink" button, **Order again** (last three distinct drinks) and the autumn banner. Light / dark / system theme. Phones can **Add to Home Screen** (web app manifest and icons).

### Admin (`/admin`)

- **Dashboard** for 7 / 30 / 90 days or all time (Asia/Manila days): orders, gross revenue, VATable sales, VAT, average order value; orders per day; peak hours; pick-up vs delivery; delivery by city and address label; pick-up by branch; top toppings, foams and syrups with their share of drinks; average water, concentrate, milk and syrup per drink (overall and per category); most popular presets and categories; average kcal, sugar and caffeine; payment methods and Beans redeemed; sign-ups per week; repeat-customer rate; level distribution; badge unlocks. Every card shows "No data yet" instead of an empty chart.
- **Orders queue**: filter by status, search by order or pick-up code, and one "Advance to …" button per order.
- **Users**: search, roles, joined date, order count, level; make or remove admins (never yourself, never the last one); add an admin with a one-time temporary password.

## Known limits

- **Demo payments only.** No payment gateway, no real SMS or email OTP.
- **No Senior Citizen / PWD discount** (20% + VAT exemption) yet.
- **Open sign-up without email verification.** The first account to register an email listed in `ADMIN_EMAILS` becomes admin; the owner registered right after the first deploy.
- Prices are modelled on CBTL PH (some are estimates); add-on rates are estimates. Nutrition is an estimate.
- The tray lives in the browser, so it doesn't follow you to another device.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React UI<br/>builder, tray, checkout]
    Engines1[Pure engines<br/>price · VAT · macros · taste]
    Canvas[Canvas share image<br/>html-to-image receipt]
  end
  subgraph Vercel["Vercel (sin1)"]
    Proxy[proxy.ts<br/>optimistic redirect]
    RSC[Server Components<br/>pages]
    Actions[Server Actions<br/>requirePermission + Zod]
    Engines2[Same pure engines<br/>re-price on the server]
    Auth[Better Auth<br/>sessions, roles, rate limits]
  end
  DB[(Neon Postgres<br/>Singapore)]
  UI --> Proxy --> RSC
  UI --> Actions --> Engines2
  UI --- Engines1
  RSC --> DB
  Actions --> DB
  Auth --> DB
```

**Folder map**

```
src/
  app/                  routes and layouts only (thin)
  components/           shared UI: shell, nav, theme toggle, CupIllustration; ui/ = shadcn
  features/<feature>/   components/, actions.ts, queries.ts, schema.ts (Zod), service.ts (pure rules), *.test.ts
                        accounts · builder · rewards · locations · checkout · orders · creations · share · admin · onboarding
  server/               auth.ts, permissions.ts, authz.ts, db/ (Drizzle schema + client)
  lib/                  format.ts (money, dates), vat.ts, utils.ts
  env.ts                validated environment
drizzle/                generated SQL migrations (never edited once applied)
scripts/                env check, dev-database guard, header check, seed, icon generator
docs/                   plan, decisions, ops, pricing, credits, documentation report, AI usage
```

**Data model (summary)**

| Table                                                      | Purpose                                                                                                |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `user`, `session`, `account`, `verification`, `rate_limit` | Better Auth (email + password, admin plugin roles)                                                     |
| `profiles`                                                 | EXP, Beans, CoffeeCoins (centavos), onboarding; created by a trigger in the user's transaction         |
| `wallet_ledger`                                            | Append-only Beans / CoffeeCoins movements                                                              |
| `user_badges`                                              | Badge unlocks (one per user and badge)                                                                 |
| `saved_locations`                                          | Delivery addresses (archived, one default)                                                             |
| `orders`                                                   | Totals in centavos, VAT, payment, address snapshot, `CM-0001` code (sequence, locked) and pick-up code |
| `order_items`                                              | Drink name, quantity, unit price, recipe (JSON), macros, taste                                         |
| `order_item_ingredients`                                   | One row per non-zero ingredient, so admin metrics are plain SQL                                        |
| `creations`                                                | Saved recipes with a stable recipe hash (unique among active)                                          |

**Security model**

- One permission map (`src/server/permissions.ts`): customers can `order.create`, `order.viewOwn`, `creation.manage`, `location.manage`; admins can also use `admin.dashboard`, `admin.orders.manage`, `admin.users.view`, `admin.users.manageAdmins`. Every protected page, action and route calls `requireUser()` / `requirePermission()`; denied admin pages are a friendly 404.
- Zod validates every input. The server **recomputes price, macros and taste** from the stored recipe and never trusts client prices.
- Money is integer centavos; times are stored in UTC and shown in Asia/Manila.
- `pnpm db:migrate` and `pnpm db:seed` refuse any database except the Neon **dev** branch (and refuse to run on Vercel). Production only migrates through Vercel's build.
- Security headers: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`. Sign-in and sign-up are rate-limited.

## Tech stack

Next.js 16.4 (App Router, TypeScript strict, Turbopack) · React 19 · Tailwind CSS v4 · shadcn/ui · next-themes · Sonner · lucide-react · React Hook Form + Zod 4 · `@t3-oss/env-nextjs` · Drizzle ORM + drizzle-kit with `pg` · Better Auth 1.7 · Vitest · ESLint + Prettier · Husky + lint-staged. Extras: `qrcode` (receipt QR), `html-to-image` (receipt PNG), `dotenv` (env for scripts), `server-only`. Charts, radar, carousel and share image are hand-rolled.

## Local setup

```bash
# Node 24 (.nvmrc) and pnpm
pnpm install
vercel link                                             # owner grants access first
vercel env pull .env.local --environment=development   # Neon dev branch only
pnpm db:migrate && pnpm db:seed                         # dev branch only (guarded)
pnpm dev                                                # http://localhost:3000
```

The seed creates an admin and two customers (passwords are written to `.env.local`), saved addresses, about 40 sample orders over the last 30 days and two creations.

### Environment variables (names only)

| Name                    | Used for                                                   |
| ----------------------- | ---------------------------------------------------------- |
| `DATABASE_URL`          | Pooled Postgres connection (app)                           |
| `DATABASE_URL_UNPOOLED` | Direct connection (migrations)                             |
| `DEV_DATABASE_ENDPOINT` | Development only: the dev branch endpoint the guard checks |
| `BETTER_AUTH_SECRET`    | Session signing (unique per environment)                   |
| `BETTER_AUTH_URL`       | Public base URL (previews use their own URL)               |
| `ADMIN_EMAILS`          | Comma-separated emails that become admin at sign-up        |
| `SEED_*`                | Development only: seed account emails and passwords        |

`pnpm env:check` lists which are set, never their values. See [.env.example](.env.example).

### Scripts

| Script                   | Does                                                            |
| ------------------------ | --------------------------------------------------------------- |
| `pnpm dev`               | Dev server                                                      |
| `pnpm check`             | ESLint, file-header check, typecheck, unit tests                |
| `pnpm verify`            | `check` plus the production build                               |
| `pnpm test`              | Unit tests (Vitest)                                             |
| `pnpm db:generate`       | SQL migration from the Drizzle schema (read it before applying) |
| `pnpm db:migrate`        | Apply migrations to the dev branch (guarded)                    |
| `pnpm db:migrate:deploy` | Used by Vercel's build only                                     |
| `pnpm db:seed`           | Seed dev data (guarded)                                         |
| `pnpm env:check`         | Which env vars are set or missing                               |

## Testing

Unit tests only (Vitest, about 215 tests): pricing and the 60% floor, VAT examples, nutrition sums and the keto case, taste-radar invariants, recipe validation and the sequence rule, Barista Table rules (what each add says, pour amounts, hopper checks, the machine display), recipe hash stability, levels, EXP, Beans caps, badges, checkout totals, pick-up times across Manila midnight, PH phone and OTP rules, order codes and status wording, saved-location rules, admin date bucketing, permissions, env validation and the dev-database guard. Tests never touch a browser, database or network.

## CI and deploy

GitHub Actions runs install (frozen lockfile), lint, typecheck, tests and a build on every push and pull request; Dependabot groups weekly updates. Pushing `main` deploys to Vercel production, whose build applies database migrations first. Preview deployments get their own Neon database branch. Runbook: [docs/ops.md](docs/ops.md).

## Credits

- Share-image background: photo by **Kate Trysh** on [Unsplash](https://unsplash.com/photos/a-close-up-of-a-wooden-table-with-a-building-in-the-background-rNVxa8QQ31c) (Unsplash License).
- Icons by [Lucide](https://lucide.dev); Inter by Rasmus Andersson; nutrition estimates based on USDA FoodData Central.
- Prices modelled on The Coffee Bean & Tea Leaf Philippines; CoffeeCoins, GCash (demo) and Maya (demo) are simulations, and CoffeeMate is not affiliated with any of these brands. Details in [docs/credits.md](docs/credits.md).

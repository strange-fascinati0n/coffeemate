# CoffeeMate: project architecture and plan

This is the living plan for CoffeeMate. It holds the brief, the roadmap, the reference tables that drive the code, and a checklist of what has shipped. Decisions live in [decisions.md](decisions.md), operations in [ops.md](ops.md), price sources in [pricing.md](pricing.md).

## Project brief

**CoffeeMate** is a coffee-ordering webapp where customers build their own drink like a game, then have it picked up or delivered. It is a solo entry to the NYHA Junior Dev hackathon (1 week, any AI tool). The challenge: _"Build a coffee-ordering webapp where customers make their own coffee online, like a game, then have it served or delivered. Elevate the coffee experience."_

Judging: (1) how much and how fast the fundamentals were learned (this file), (2) a clean, scalable, industry-standard repo, (3) proper use of AI tools ([ai-usage.md](ai-usage.md)), (4) team-collaboration readiness ([documentation-report.md](documentation-report.md)).

### Who uses it

- **Students:** budget-conscious, macro-tracking, chasing EXP and rewards.
- **White-collar workers:** quick re-ordering, pick-up scheduling, fast checkout.
- **Novelty drinkers:** custom recipes, the taste radar, flavour experiments.
- **Admin:** sees who signed up, what is ordered, and business metrics.

### Jobs it does

1. Build a drink on a playable barista table (drag, hold to pour, live cup) in a realistic sequence, with a precise Lab view and live price, nutrition and taste feedback.
2. Check out for pick-up or delivery with simulated Philippine e-wallet payment.
3. Level up, earn Coffee Beans and unlock badges.
4. Save and re-order custom drinks, and share a picture of the finished drink.
5. Give the admin an operations view: orders queue, users and admins, business metrics.

### Main entities

User/profile, recipe (a drink's settings), order, order item, order item ingredient, saved location, creation (saved recipe), wallet ledger entry, badge unlock.

**MVP done** = every MVP feature works on production, on a phone and on desktop, in light and dark mode, with all payments simulated and labelled "Demo, no real payment".

## Architecture at a glance

- **Next.js 16 App Router** (TypeScript strict) on Vercel (`sin1`), **Neon Postgres** (AWS Singapore) through **Drizzle ORM**, **Better Auth** (email + password, admin plugin) with sessions in our database.
- `src/app` holds thin routes; `src/features/<feature>` holds each feature's components, server actions, queries, Zod schemas and **pure business rules** (`service.ts`, unit tested).
- `src/server` holds auth, the permission map (`permissions.ts`), the enforcement helpers (`authz.ts`) and the database schema.
- The server **recomputes price, nutrition and taste** from the stored recipe for every order; client prices are never trusted.
- Money is integer centavos, VAT-inclusive; times are stored in UTC and shown in Asia/Manila.

## Roadmap

MVP, in build order:

1. Accounts, roles and admin users screen.
2. Catalog and engines (pricing, VAT, nutrition, taste, recipe validation), pure logic.
3. Barista Builder.
4. Rewards (EXP, levels, Coffee Beans, CoffeeCoins, badges).
5. Saved locations.
6. Tray and checkout (pick-up/delivery, simulated payments).
7. Orders, tracking and receipt.
8. My Barista Creations and the share image.
9. Onboarding, Home, theme polish (plus "Add to Home Screen" install support).
10. Admin orders queue and business dashboard.

After the MVP (not now): real payment gateway, real SMS/email OTP, Senior/PWD discounts, admin-editable catalog and prices, order cancellation and refunds, push notifications, backups, e2e tests.

## Checklist

- [x] Phase 0 · Preflight: tools and accounts checked (2026-10-28)
- [x] Phase 1 · Plan approved (2026-10-28)
- [x] Phase 2 · Scaffold, quality gates, agent files (2026-10-28)
- [x] Phase 3 · Provision Vercel + Neon, env vars (2026-10-28)
- [x] Phase 4 · Foundations: env, database, auth, shell, seed (2026-10-28; migrations 0000_foundation, 0001_profile_on_user_insert)
- [x] Phase 5 · First deploy, owner admin sign-up (2026-10-28, https://coffeemate-orcin.vercel.app)
- [x] Phase 6 · MVP (shipped 2026-10-28; migrations 0002–0007, all additive)
  - [x] 1 · Accounts, roles, admin users: /admin/users, make/remove/add admin; owner is admin via ADMIN_EMAILS
  - [x] 2 · Catalog and engines: 29 presets, pricing with 60% floor and premiums, VAT, nutrition, taste, recipe rules (pure, unit tested)
  - [x] 3 · Barista Builder: 5 strict steps, live cup, price, macros, radar, phone stats sheet
  - [x] 4 · Rewards: EXP levels, Beans, CoffeeCoins with demo top-up, 6 badges (migrations 0002 rewards, 0003 welcome Beans)
  - [x] 5 · Saved locations: max 8, one default, archive (migration 0004)
  - [x] 6 · Tray and checkout: pick-up ETA/slots or delivery, GCash/Maya demo OTP, CoffeeCoins, Beans; one transaction (migrations 0005 orders, 0006 code lock)
  - [x] 7 · Orders, tracking, receipt: 15 s live tracking, receipt PNG, QR pick-up code
  - [x] 8 · Creations and share image: save/rename/icon/archive, one-tap reorder, 1080×1350 canvas image (migration 0007)
  - [x] 9 · Onboarding, Home, theme, install: intro carousel, Order again, autumn banner, web manifest + icons
  - [x] 10 · Admin queue and dashboard: status filter + code search, advance button, 20+ metrics in Asia/Manila
  - [x] Look check (390 px and desktop, light and dark, customer and admin), docs, ship
  - Owner to-dos: click through production (checklist in the final report); export AI logs to docs/ai-logs/.
- [x] Phase 7 · Wrap-up docs (2026-10-28): runbook in ops.md, full README, documentation report, AI usage
- [x] Barista Table (2026-10-28): `/build` is a playable Station (pantry → hopper, hold to brew, drag-pour) plus a Barista Lab of sliders on one recipe; undo 20 deep. No migration. Owner to-do: real-phone touch check.
- [x] Station ring (2026-10-28): shelf items circle the cup (categories in the corners), category marks + ingredient badges on equipment, Lab in two flowing columns, receipt QR centred. No migration.
- [x] Coffee machine (2026-10-28): the Station machine is an illustrated espresso machine (glass hopper, display from `machineStatus()`, push buttons, portafilter drip, drip tray). No migration.
- [x] Cold water and admin formatting (2026-10-28): iced drinks use "Cold water" (machine, display, Lab); admin tabs sized to fit on desktop, stat figures never cut off, order filters wrap on phones. No migration.
- [x] Finalized (2026-10-28). Owner to-dos: real-phone check of the Station; export AI logs to docs/ai-logs/; before launch, add email verification and wipe test data (ops.md "At launch").

## Reference tables

These tables drive `src/features/builder/catalog.ts`, `pricing-config.ts` and `src/lib/vat.ts`. Sources per price are in [pricing.md](pricing.md).

### Money and VAT

- Prices come from Coffee Bean & Tea Leaf Philippines and are **VAT-inclusive** (PH VAT 12%, checked Oct 2026). Stored as integer centavos.
- `vatBreakdown(gross)` → `vatableSales = round(gross × 100 / 112)` (half up), `vat = gross − vatableSales`. ₱112.00 → ₱100.00 / ₱12.00; ₱171.00 → ₱152.68 / ₱18.32; 0 → 0 / 0.
- VAT is computed on the final sale total (drinks after the level discount, plus delivery fee), **before** Coffee Beans, because Beans are a form of payment, not a price cut.
- Out of scope: Senior/PWD discounts.

### Preset prices (VAT-inclusive pesos)

**list** = CBTL PH in-store price (regular). **est** = delivery-app price ÷ 1.25.

| Category        | Presets                                                                                                                                                                                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Coffee (hot)    | Espresso 115 (list); Americano 135 (list); Cappuccino 138 (list); Cafe Latte 153 (list); Vanilla Latte 166 (list); Mocha Latte 168 (list); Caramel Macchiato 171 (list)                                                                                                                                              |
| Decaf (hot)     | Decaf Americano 135 (est); Decaf Latte 153 (est); Decaf Mocha Latte 168 (est)                                                                                                                                                                                                                                        |
| Tea             | English Breakfast Tea 168 (est); Jasmine Green Tea 168 (est); Matcha Latte 196 (est); Chai Tea Latte 196 (est)                                                                                                                                                                                                       |
| Non-Caffeinated | Lemon Chamomile Tea 168 (est); Moroccan Mint Herbal Tea 168 (est); Double Chocolate Latte 173 (list); White Chocolate Dream Latte 172 (list)                                                                                                                                                                         |
| Cold Drinks     | Cold Brew 160 (est); Cold Brew Latte 168 (list); Iced Americano 148 (est); Iced Cafe Latte 160 (est); Iced Caramel Macchiato 196 (list); Iced Mocha Latte 188 (est); Iced Chocolate 188 (est); Iced Matcha Latte 180 (est); Ice Blended Mocha 176 (est); Ice Blended Caramel 216 (est); Iced Spanish Latte 216 (est) |

Each preset has a realistic default recipe (240–360 ml) that passes validation; its base price covers exactly that recipe.

### Pricing engine

`price = max(round(0.6 × presetPrice), presetPrice + Σ rate × (amount − presetDefaultAmount))` over every ingredient (adding charges, reducing credits), rounded to the nearest whole peso, then plus flat premium surcharges (charged once when a premium topping is above 0 and the preset default is 0). Rates are VAT-inclusive estimates modelled on CBTL PH:

| Ingredient group                               | Rate               |
| ---------------------------------------------- | ------------------ |
| Water                                          | ₱0/ml              |
| Espresso (regular and decaf)                   | ₱1.50/ml           |
| Brewed coffee / cold brew concentrate          | ₱1.00/ml           |
| Tea concentrate (black, green, chai, herbal)   | ₱0.60/ml           |
| Matcha base                                    | ₱2.50/ml           |
| Chocolate base                                 | ₱1.00/ml           |
| Whole milk                                     | ₱0.15/ml           |
| Soy milk                                       | ₱0.30/ml           |
| Coconut milk                                   | ₱0.35/ml           |
| Oat milk / Almond milk                         | ₱0.40/ml           |
| Condensed milk                                 | ₱0.25/ml           |
| Vanilla, Hazelnut, Caramel, Brown Sugar syrups | ₱2.00/ml           |
| Pumpkin Spice syrup (seasonal)                 | ₱2.50/ml           |
| Cold Foam                                      | ₱1.00/g            |
| Espresso Foam                                  | ₱1.20/g            |
| Pumpkin Cream Foam (unlockable)                | ₱1.50/g            |
| Cinnamon, Nutmeg                               | ₱2.00/dash         |
| Cocoa Dust                                     | ₱3.00/dash         |
| Caramel Drizzle                                | ₱0.80/g            |
| Whipped Cream                                  | ₱0.90/g            |
| Boba Pearls                                    | ₱0.30/g + ₱20 flat |
| Chocolate Chips                                | ₱1.00/g + ₱10 flat |
| Maple Drizzle (unlockable)                     | ₱1.00/g + ₱10 flat |

### Recipe shape and slider rules (`recipeSchema`)

- Fields: `baseId`, `waterMl`, `concentrateMl`, `dairy` {whole, oat, almond, soy, condensed, coconut} ml, `syrups` {vanilla, hazelnut, caramel, pumpkinSpice, brownSugar} ml, `foams` {coldFoam, espressoFoam, pumpkinCream} g, `toppings` {cinnamon, nutmeg, cocoaDust} dashes and {caramelDrizzle, whippedCream, bobaPearls, chocolateChips, mapleDrizzle} g.
- Steps: water, concentrate, dairy 10 ml; syrups 5 ml; foams 5 g; drizzle, whipped cream, chips 5 g; boba 10 g; powders 1 dash.
- Maximums: water 400 ml, concentrate 240 ml, each dairy 300 ml, each syrup 30 ml and all syrups 60 ml, each foam 40 g, whipped cream 60 g, boba 100 g, chips/drizzle 30 g, dashes 6.
- Espresso is labelled "1 shot = 30 ml", in 10 ml steps.
- Cup capacity: water + concentrate + dairy + syrups ≤ 480 ml (foams and toppings not counted).
- Sequence rule (also on the server): water + concentrate ≥ 60 ml, and ≥ 30 ml concentrate for espresso/matcha presets, before any dairy, syrup, foam or topping. Error: "Pour your base first."
- Unlockables (Maple Drizzle at Level 3, Pumpkin Cream Foam at Level 7) are rejected unless the user's level allows them.
- Recipe hash: stable hash of the normalized recipe, used to detect duplicate creations.

### Nutrition engine

Per-unit kcal, carbs, fat, protein, sugar, caffeine (liquids per ml, foams/toppings per g, powders per dash ≈ 0.5 g), from USDA FoodData Central. Caffeine: espresso 2.1 mg/ml, decaf espresso 0.1, cold brew concentrate 1.0, matcha 0.6, black tea 0.4, green tea 0.15, chai 0.3, herbal/chamomile/mint/chocolate 0. Almond milk is unsweetened barista (0 g sugar). Shown as "Estimated": kcal whole, grams 1 decimal, caffeine whole mg.

### Taste engine

Per-unit intensities for [boldness, sweetness, creaminess, spice], profile clamped 0–100. Invariants: within 0–100; plain espresso has sweetness, creaminess and spice 0; syrup never lowers sweetness; dairy never lowers creaminess nor raises boldness; concentrate never lowers boldness; Pumpkin Spice, cinnamon, nutmeg and chai raise spice. Shown as a hand-rolled SVG radar.

### Rewards

| Level | EXP  | Title             |
| ----- | ---- | ----------------- |
| 1     | 0    | Home Brewer       |
| 2     | 100  | Kitchen Brewer    |
| 3     | 250  | Café Regular      |
| 4     | 450  | Latte Learner     |
| 5     | 700  | Artisan Barista   |
| 6     | 1000 | Roast Whisperer   |
| 7     | 1350 | Flavor Alchemist  |
| 8     | 1750 | Crema Crafter     |
| 9     | 2200 | Head Barista      |
| 10    | 2700 | Coffee Mastermind |

- EXP: +50 per drink ordered, +1 per ₱10 of the order total (floor); +25 for saving a creation with a new recipe hash.
- Unlocks: L3 Maple Drizzle; L5 3% off drinks; L7 Pumpkin Cream Foam; L10 7% off and a gold cup rim on share images.
- Coffee Beans: earn 1 per ₱10 paid with e-wallet/CoffeeCoins (floor); 1 Bean = ₱0.50; cover at most 50% of the amount due, in 10-Bean steps; 100 welcome Beans.
- CoffeeCoins: mock peso wallet, ₱1,000.00 to start, "Demo top-up" adds ₱500.00.
- Badges: The Mad Chemist (all 5 syrups ≥ 5 ml in one drink), Autumn Purist (Pumpkin Spice + ≥ 1 dash cinnamon), Keto King (ordered drink with 0.0 g sugar and ≥ 120 ml), First Sip (first order), Bean Counter (first Beans spent), Recipe Collector (5 saved creations).

### Checkout

- Delivery fee: flat ₱59.00 incl. VAT. Pick-up: free.
- Total = drinks − level discount + delivery fee → VAT breakdown → Beans reduce the amount due.
- Pick-up ETA: now + (5 + 2 × drinks) min, rounded up to the next 5 min (Asia/Manila); scheduled slots every 15 min up to 3 h ahead.
- Branches: CoffeeMate Makati (Ayala), BGC (Taguig), Quezon City (Maginhawa), Manila (España).
- Payments (all simulated): GCash (demo), Maya (demo) with an on-screen OTP 123456; CoffeeCoins; Beans + one of the e-wallets.

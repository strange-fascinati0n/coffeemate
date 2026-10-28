# Decisions

One line per decision, newest at the bottom. Format: **number · topic** (source): value.

- **1 · Name / slug** (owner): CoffeeMate / `coffeemate`.
- **2 · Users** (owner): the public (customers) plus admins.
- **3 · Commercial use / Vercel plan** (owner): hackathon demo, non-commercial, Vercel Hobby. Move to Vercel Pro if a real shop ever uses it.
- **4 · Sign-in** (owner): open sign-up, email + password, no email verification, no email service.
- **5 · Roles** (owner): `user` (shown as "Customer") and `admin`. The owner's email becomes the first admin through `ADMIN_EMAILS`; admins can add admins.
- **6 · Admin-email risk** (owner): sign-up has no email verification, so whoever registers an `ADMIN_EMAILS` address first becomes admin. Mitigation: the owner registers right after the first deploy.
- **7 · Uploads** (owner): none. The share image is drawn in the browser; one stock photo is committed in `public/`.
- **8 · Share image** (owner): browser canvas over a free-licence table photo (fallback: a table drawn in code). No paid or AI services, no `next/og`.
- **9 · Prices** (owner): CBTL PH in-store prices, VAT-inclusive; "est" items are the delivery price ÷ 1.25; add-on rates are estimates. One search (Oct 2026) found no in-store price for an "est" item, so none changed.
- **10 · VAT** (default, checked Oct 2026): 12%, prices VAT-inclusive, VAT = total × 12/112 rounded half up, computed before Beans.
- **11 · Beans** (default): 1 Bean per ₱10 paid; 1 Bean = ₱0.50; at most 50% of the amount due, in 10-Bean steps. Beans are tender, not a price cut.
- **12 · Delivery fee** (default): flat ₱59.00 incl. VAT.
- **13 · Mad Chemist badge** (default, flagged): one drink with all 5 syrups at ≥ 5 ml each. The spec's "5+ syrup combos" is ambiguous.
- **14 · Drag-and-drop** (default): not used; tap-to-layer tiles with steppers.
- **15 · Payments** (owner): all simulated. GCash/Maya as text only, OTP shown on screen, CoffeeCoins mock wallet, labelled "Demo".
- **16 · Cancellation / refunds** (default): not in the MVP.
- **17 · Data privacy** (default, flagged for owner review): minimum data; a consent checkbox at sign-up (Philippine Data Privacy Act wording); only the last 4 digits of the demo phone are stored; no personal data in logs.
- **18 · Backups** (default): later.
- **19 · Domain** (default): `coffeemate.vercel.app` was already taken by another Vercel project, so production is `https://coffeemate-orcin.vercel.app` (assigned by Vercel).
- **20 · Theme** (owner): autumn palette, light and dark, follows the system, with a toggle.
- **21 · Region** (default): Singapore (Vercel `sin1`, Neon AWS Singapore), the closest to Manila.
- **22 · Formats** (default): integer centavos shown as "₱31,387.00"; stored in UTC, shown in Asia/Manila as "Sep 17, 2026".
- **23 · Ship path** (default): straight to production until launch; preview on request or for risky changes. At launch the default flips to preview first and production test data is wiped.
- **24 · Install to home screen** (owner, Oct 28): add a web app manifest and icons so phones can "Add to Home Screen". No service worker or offline mode.
- **25 · Cache Components off** (default): `cacheComponents` and `partialPrefetching` are off. Nearly every screen is per-user and rendered per request, so the Suspense-around-every-session rule adds risk without a speed gain here.
- **26 · Vercel scope** (default): the personal Hobby team `Pul4ng_K4rtily4`, the only Hobby scope on the account.
- **27 · Tray storage** (default): the tray lives in the browser (localStorage), so it does not follow the user across devices.
- **28 · Seasonal items** (default): Pumpkin Spice syrup is always available (no date window).
- **29 · Env loading in scripts** (default): `dotenv` loads `.env.local` for scripts and `drizzle.config.ts`.
- **30 · Profile creation** (default, prompt vs code): Better Auth runs "after create" hooks only after its transaction commits, so a Postgres `AFTER INSERT` trigger on `user` creates the profile in the same transaction instead. It covers sign-up, admin-created users and the seed. The role is still set in Better Auth's "before create" hook with `resolveRole`.
- **31 · Better Auth CLI** (default): the CLI is now the `auth` package (`pnpm dlx auth@1.7.14 generate`); the generated `schema/auth.ts` is not edited by hand and is skipped by the header check.
- **32 · Better Auth tables** (default): Better Auth generates `timestamp` (without time zone) columns for its own tables; we keep them as generated. Our tables use `timestamptz`.
- **33 · Logging** (default): Better Auth's logger is set to `warn` because it logs sign-up emails at `info`.
- **34 · Rate limits** (default): sign-in 5 per minute, sign-up 3 per minute per IP, stored in the database.
- **35 · Temporary password charset** (default): 16 characters without look-alikes (0/O, 1/l/I) or `#`, quotes and spaces, so values are safe in `.env` files.
- **36 · WCAG contrast** (default): brand colours unchanged; foregrounds adjusted. Light: Chestnut `#1C100B` text on Burnt Sienna buttons (5.2:1; white is 3.6:1, Cocoa 4.2:1); brand-coloured text `#C2410C` (4.8:1 on linen); gold text `#B45309` (4.7:1); muted text `#6B4A3A` (7.3:1). Dark: Chestnut text on Amber buttons (5.8:1; Cream is 3.1:1); Cream on Terracotta fills (5.0:1); terracotta-toned text `#FB923C` on Chestnut (8.2:1, Terracotta itself is 3.6:1); muted `#C9B8AE` (9.7:1).

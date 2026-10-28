# CoffeeMate

Build your own coffee like a game, step by step in a real barista sequence, with live price, nutrition and a taste radar, then pick it up or have it delivered. Built for the NYHA Junior Dev hackathon.

> All payments are simulated. Demo, no real payment.

## Quick start

```bash
pnpm install
vercel env pull .env.local --environment=development   # dev database only
pnpm db:migrate && pnpm db:seed
pnpm dev
```

## Scripts

| Script             | Does                                              |
| ------------------ | ------------------------------------------------- |
| `pnpm dev`         | Start the dev server                              |
| `pnpm check`       | Lint, file-header check, typecheck, unit tests    |
| `pnpm verify`      | `check` plus the production build                 |
| `pnpm db:generate` | Generate SQL migrations from the Drizzle schema   |
| `pnpm db:migrate`  | Apply migrations (refuses any database but `dev`) |
| `pnpm db:seed`     | Seed test users and orders (dev only)             |
| `pnpm env:check`   | Show which env vars are set or missing            |

## Architecture

Next.js 16 (App Router, TypeScript) on Vercel, Neon Postgres via Drizzle ORM, Better Auth, Tailwind CSS v4 and shadcn/ui. Routes in `src/app` stay thin; each feature lives in `src/features/<feature>` with its pure business rules in `service.ts`. See [docs/plan.md](docs/plan.md).

## Deploy

Pushing `main` deploys to production on Vercel; the build applies database migrations first. See [docs/ops.md](docs/ops.md).

## Known limits

Demo payments only, no Senior/PWD discounts, and open sign-up without email verification (the first person to register an admin email becomes admin; the owner registers right after the first deploy).

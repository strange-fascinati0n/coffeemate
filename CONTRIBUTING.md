# Contributing to CoffeeMate

Thanks for helping. This guide covers how we branch, commit, check and ship.

## Setup

1. Install Node.js 24 (`.nvmrc`) and pnpm (`npm i -g pnpm`).
2. `pnpm install`
3. Ask the owner for access to the Vercel project, then `vercel link` and `vercel env pull .env.local --environment=development`. Local development always uses the Neon **dev** branch, never production.
4. `pnpm db:migrate && pnpm db:seed`, then `pnpm dev` and sign in with a seed account from `.env.local`.

## Branches

- `feat/<slug>` for features, `fix/<slug>` for bug fixes, `docs/<slug>` for docs-only work, `chore/<slug>` for tooling.
- Keep branches short-lived and focused on one item from `docs/plan.md`.

## Commits

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(builder): add capacity bar to the cup
fix(checkout): cap Beans at half the amount due
docs(plan): tick saved locations
chore(deps): bump drizzle-orm
```

Scopes match the feature folders: `accounts`, `builder`, `rewards`, `locations`, `checkout`, `orders`, `creations`, `share`, `admin`, `onboarding`, plus `db`, `auth`, `ui`, `ci`, `deps`, `plan`.

The pre-commit hook (Husky + lint-staged) runs ESLint and Prettier on staged files only.

## Checks

| Command       | What it runs                                          |
| ------------- | ----------------------------------------------------- |
| `pnpm check`  | ESLint, the file-header check, TypeScript, unit tests |
| `pnpm verify` | `pnpm check` plus the production build                |

CI runs the same steps on every push and pull request.

## Code rules (short version)

- Business rules are pure functions in `src/features/<feature>/service.ts`, with unit tests next to them.
- Every protected server entry point calls `requirePermission()`; every input is validated with Zod.
- Money is integer centavos; times are UTC in the database and Asia/Manila on screen.
- Every hand-written source file starts with a one-line comment saying what it is for.
- Database changes: `pnpm db:generate`, read the SQL, additive only, `pnpm db:migrate` (dev only). Never `drizzle-kit push`.
- Only unit tests: no browser, database or network in tests.

The full rules live in `CLAUDE.md` and `.claude/rules/` (they also guide the AI assistant).

## Pull requests

Fill in `.github/pull_request_template.md`: what and why, how it was checked (including the 390 px / desktop / dark-mode look check for screen changes), and any migration.

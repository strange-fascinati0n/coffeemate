# CoffeeMate

Coffee-ordering webapp (NYHA Junior Dev hackathon): customers build a drink step by step like a game (live price, macros, taste radar), then pick it up or get it delivered, paying with simulated PH e-wallets. EXP, levels, Coffee Beans and badges keep them coming back; admins run an orders queue and a business dashboard.

@AGENTS.md

Docs (read only what the task needs, Grep first): `docs/plan.md` (brief, roadmap, reference tables, checklist), `docs/decisions.md`, `docs/ops.md` (resources, runbook), `docs/pricing.md`, `docs/credits.md`, `docs/documentation-report.md`, `docs/ai-usage.md`.

## Commands

- `pnpm dev` · `pnpm typecheck` · `pnpm test` · `pnpm check` (lint + header check + types + tests) · `pnpm verify` (check + build)
- `pnpm db:generate` (SQL from schema) · `pnpm db:migrate` · `pnpm db:seed` · `pnpm db:studio`: `db:migrate` and `db:seed` refuse any database but `dev`; Vercel's build runs `db:migrate:deploy`.
- `pnpm env:check`: lists which env vars are set or missing (never values).
- Look checks: `/api/dev/sign-in?as=admin|customer1|customer2&next=/path` signs in a seed account (dev server only). If Chrome is maximized, load the screen in a 390 px same-origin iframe (allowed in dev only).

## Where things live

- `src/app/`: routes and layouts only; thin, they call into features.
- `src/components/ui/`: shadcn components (generated). `src/components/`: shared app components (shell, nav, theme toggle, `CupIllustration`).
- `src/features/<feature>/`: `components/`, `actions.ts`, `queries.ts`, `schema.ts` (Zod), `service.ts` (pure rules), `*.test.ts`.
- `src/server/`: `auth.ts`, `permissions.ts`, `authz.ts`, `db/` (schema/, index.ts).
- `src/lib/`: `format.ts` (money, dates), `vat.ts`, `utils.ts`. `src/env.ts`: validated env.
- `drizzle/`: generated SQL migrations. `scripts/`: env check, dev-db guard, header check, seed. `docs/`: see above.

## Code rules

- Business logic is pure functions in `features/<x>/service.ts`; actions and routes stay thin.
- `requirePermission()` on the server for every protected entry point; new actions go into `permissions.ts` (and its test).
- Zod at every boundary (forms, actions, route handlers, env).
- The server recomputes price, macros and taste from the recipe. Never trust client prices.
- Money in integer centavos; prices are VAT-inclusive; UTC stored, Asia/Manila shown.
- UUID keys; human codes (`CM-0001`) are separate locked columns.
- Archive, don't delete.
- Every hand-written source file starts with a very short "what this file is for" comment (`pnpm lint` enforces it).
- No Vercel-only APIs; never use `next/og` / `ImageResponse`; no new dependency without a one-line reason.
- Additive migrations only; never edit an applied migration.

## UI rules

- Tokens in `globals.css`; shadcn components first.
- Loading, empty and error states for every screen.
- Works at 390 px and in both themes (the look check covers it; the owner re-checks on production, or on the preview when one is used).
- Touch targets ≥ 44 px, inputs ≥ 16 px, respect `prefers-reduced-motion`.

## Work rhythm

- Plan first, against the real code: read the files the prompt names and every component of the screens it changes. The plan covers the slices, per changed screen what's there now → what changes (no doubled controls), the case table (text and controls per role and record kind), the ripple (other places that show, email, export or reset the same data), and where the prompt and the code disagree. One approval; then build straight through without stopping between slices.
- Work on a local branch (`feat/<slug>`, `fix/<slug>`); don't push it (see Ship).
- Run commands that ask for permission (`pnpm add`) right after the plan's approval, while I'm still at the keyboard.
- After each slice: `pnpm check` (lint, types, unit tests) and commit.
- Read what the plan needs once; don't re-read docs you've already read this session.
- When screens change: one look check per changed screen on localhost at 390 px and desktop width (dark mode if colours change), with the roles and record kinds from the case table. Fix doubled or missing controls, overflow, cut-off text and wrong wording. No saved screenshots; nothing for logic-only work.
- For pages, look for errors through the next-devtools MCP (`get_errors`) with the dev server running.
- When a check fails, fix the cause and re-run only that check. If it still fails after 3 different fixes, stop and tell me.
- Read only what you need (Grep/Glob first). Trim long output (`| tail -n 40`). Summarize; don't paste files or diffs back to me.
- End of the item, in one docs commit: one line in `docs/plan.md` (what shipped, migration, owner to-dos); decisions only for choices I'd care about, not implementation notes; other docs only where their facts changed. Then stop the dev server (it shares `.next` with the build), run `pnpm verify` once, and ship.
- If the session is compacted, re-read `docs/plan.md` and continue from the first unfinished slice.

## Tests (unit tests only)

- Test pure functions where mistakes are costly: money and totals, permission rules, status rules and ID codes, date boundaries in Asia/Manila, upload validation, and which text or control shows for which case.
- Tests never need a browser, a database or the network. External services are mocked.
- No tests for screens, styling, or code that only passes data through.
- Never add browser (e2e) tests, screenshot scripts or database test setups unless I ask.

## Ship (until launch: straight to production)

I test on production (https://coffeemate-orcin.vercel.app) until launch; test data there is wiped before launch. Shipping is the last step of the work; the `git push` permission prompt is my OK.

Production path (default):

1. After `pnpm verify` passes and everything is committed: `git push origin HEAD:main` (fast forward only). If rejected because `main` moved: `git rebase origin/main`, `pnpm check`, push again.
2. Wait for that commit's production deployment (`vercel ls --prod 2>&1`, every 20 s, 10 min at most). Don't wait for CI. Then `curl` production `/api/health` and the feature's main route.
3. `git switch main && git pull --ff-only && git branch -d <branch>`.
4. Report: what shipped, then a short checklist of production URLs to click through, including on my phone and in dark mode. Never localhost, unless the feature is dev-only tooling. Last line: "Safe to close" (or what's still running).

If the Vercel build fails, production keeps the previous deployment: fix on the branch and push again. If production is broken: `vercel rollback` (asks), then fix forward.

Preview path: only when I say "preview first", or when the plan flags a migration that backfills or changes existing data, sign-in/auth, money, prices or payment rules, env vars or infra. Push the branch, wait for its preview, `vercel curl <url>/api/health`, give me the preview link and checklist, and stop. On my "merge": steps 1–4, then delete the remote branch and its Neon preview branch.

Never touch production data (my own testing there is mine). No other push, merge or deploy.

## Don't touch

Applied files in `drizzle/`, `.env*` (never read them; `.env.example` is fine), the lockfile by hand.

# How AI tools were used

CoffeeMate was built by one person in a week with AI tools. This page explains which tools did what, and which rules kept the AI accountable.

## Tools and roles

| Tool                        | Used for                                                                                                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Claude** (chat)           | Planning the product and architecture with the owner: personas, the five-step builder rules, pricing and VAT model, reward rules, data model, security model, and the detailed "init prompt" that specified phases, rules, tests and the ship process.                          |
| **Claude Code** (CLI agent) | Doing the build from that prompt: checking the machine and accounts, scaffolding with the official CLIs, provisioning GitHub, Vercel and Neon (with the owner approving each login), writing the code and tests, running checks, look-checking screens in Chrome, and shipping. |

The owner made the product decisions (marked "owner" in [decisions.md](decisions.md)), approved the plan before any code, approved every `git push`, and created the admin account on production personally (the AI never handled that password).

## What kept the AI in check

- **Plan first, one approval.** Phase 1 was a one-screen plan of resources, tables, routes, permissions and dependencies; nothing was built until the owner said OK. Later work follows the same rhythm (`CLAUDE.md` → "Work rhythm").
- **Written rules the agent loads.** `CLAUDE.md` holds the code, UI, test and ship rules. `.claude/rules/` adds scoped rules for the stack (version traps found during the build), the database (additive migrations, dev-only guard) and security (permission checks, one-transaction wallet writes, no personal data in logs).
- **Small slices with checks.** Each feature was built as schema → pure rules with unit tests → queries and actions → screens, then `pnpm check` and a commit. The git history shows one feature per commit.
- **Pure, tested business logic.** Every money, permission, status and time rule is a pure function with unit tests (about 215), so mistakes surface in CI, not in production.
- **The server distrusts the client.** Prices, macros and taste are recomputed on the server; this is a rule in `CLAUDE.md`, not just a habit.
- **Guard rails on data and secrets.** The agent could not read `.env*` files (permission deny rule); values were piped between commands and never printed. Database scripts refuse anything but the dev branch. `drizzle-kit push` is denied.
- **Human approval for outward actions.** `.claude/settings.json` makes `git push`, `vercel env add`, deploys, rollbacks and dependency installs ask first.
- **Look checks in a real browser.** Screens were opened on localhost at 390 px and desktop, in light and dark mode, as customer and admin; issues found there were fixed and are listed in the commit history ("look-check fixes").
- **Decisions are recorded.** Whenever the prompt and reality disagreed (for example the taken `coffeemate.vercel.app` domain, or Better Auth running its hooks after the transaction), the agent chose a default and recorded it in `decisions.md` for the owner to review.

- **Iterating on feedback.** After the MVP, the owner reviewed production and asked for changes (the Barista Table, the ring of ingredients around the cup, ingredient badges, the coffee machine). Each went through the same loop: a short plan with a case table, one approval, slices with checks, a look check, then ship.

## Conversation logs

Logs are exported by the owner and added under `docs/ai-logs/`.

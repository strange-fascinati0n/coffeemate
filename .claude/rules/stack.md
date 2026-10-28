---
paths:
  - "src/**"
  - "*.config.*"
  - "next.config.ts"
  - "package.json"
  - "vercel.json"
---

# Stack rules

- **Docs first.** For framework APIs, read the installed version's docs (`node_modules/next/dist/docs/`, the next-devtools MCP `nextjs_docs` tool, or the library's own docs), not memory.
- Versions: Next.js 16.4.x (keep ≥ 16.3.6), React 19.3, Tailwind CSS v4, Better Auth 1.7, Drizzle ORM 0.45 / drizzle-kit 0.31, Zod 4, Vitest 5, pnpm 12, Node 24.

## Traps (add every new one here)

- Next.js 16 uses `proxy.ts`, not `middleware.ts`. It only does optimistic redirects; real checks live in `authz.ts`.
- Tailwind v4 is configured in CSS (`@import "tailwindcss"`, `@theme`). There is no `tailwind.config.js`. create-next-app 16.4 wires Tailwind through the `@tailwindcss/turbopack` loader in `next.config.ts` (no PostCSS config).
- **Security:** CVE-2026-94545 (critical) hit `ImageResponse` / Satori in Next.js 16.2.0–16.3.5. We never use `next/og` or `ImageResponse`.
- create-next-app 16.4 turns on `cacheComponents` + `partialPrefetching` by default. They are **off** here (decision 25). With them on, any `cookies()`/`headers()` read outside `<Suspense>` is a build error.
- create-next-app writes `AGENTS.md`, and `next dev` re-adds its block. Keep it committed; `CLAUDE.md` imports it.
- shadcn 4 (`radix-nova` style) imports `cn` from the `cn` package (shadcn's clsx + tailwind-merge replacement), re-exported from `src/lib/utils.ts`.
- pnpm 12 blocks dependency build scripts unless they're listed in `pnpm-workspace.yaml` `allowBuilds`. Better Auth's optional peers (`@prisma/client`, `better-sqlite3`) are set to `false`; `esbuild` is `true`.
- corepack can't write to `C:\Program Files\nodejs` without admin rights; pnpm was installed with `npm i -g pnpm`.
- The Better Auth CLI is the `auth` package now (`@better-auth/cli` is stale at 1.4 and pulls Prisma and SQLite). Run `pnpm dlx auth@1.7.14 generate --config src/server/auth.ts --output src/server/db/schema/auth.ts --yes` with `SKIP_ENV_VALIDATION=1` and a dummy `DATABASE_URL`.
- `server-only` throws outside Next, so nothing the CLI, scripts or seed load may import it (`db/index.ts`, `auth.ts`). Use it in `authz.ts` and `queries.ts`.
- Better Auth `create.after` database hooks run **after** the transaction commits; same-transaction work needs a Postgres trigger (decision 30).
- Zod 4: use `z.email()`, `z.uuid()` and `{ error: "…" }` (not `message`) for custom errors.
- create-next-app initialised git on `master`; the repo uses `main`.
- `tsc` needs Next's generated route types (`LayoutProps`, typed routes), so `pnpm typecheck` runs `next typegen` first. Route-group layouts type `children` as `React.ReactNode`.
- `tsx` scripts with top-level await must be `.mts`; plain `.ts` compiles to CJS.
- dotenv treats `#` in an unquoted value as a comment. Write generated values quoted.
- `vercel env add` in non-interactive mode needs `--environment <env> --yes` with the value on stdin. Capture `neonctl connection-string` output in a variable first (it writes to stderr when piped).
- `neonctl auth` times out after 60 s; the owner runs it with `! npx neonctl auth`.
- The Vercel Neon integration installs agent skills into `.agents/` and `.claude/skills/`; they were removed (no skills at init).
- `pg` warns that `sslmode=require` is treated as `verify-full`; harmless with Neon's valid certificates.
- Avoid big multi-line heredocs in the Bash tool on Windows; write files with the Write tool.
- Next 16.4 dev on Windows: with `logging.browserToTerminal` on, each browser log line is written to `.next/dev/logs`, the watcher recompiles and the page reloads forever. The trigger is the dev log file written by Next's built-in MCP server (`logging: false` does not stop it). `next.config.ts` sets `experimental.mcpServer: false`, so the next-devtools `get_errors` tool is unavailable: read the browser console instead.
- Claude in Chrome cannot resize a maximized window; un-maximize it for 390 px checks.
- next-themes 0.4.6 + React 19.3 logs "Encountered a script tag while rendering React component" in dev. It is the theme script and is harmless.
- Postgres `GROUP BY` must match the SELECT expression exactly. Drizzle binds `${value}` as a new parameter each time, so constants inside grouped expressions (time zone names) go in with `sql.raw`.
- For 390 px look checks with a maximized Chrome, the dev server allows same-origin framing (`next.config.ts`, development only), and the screen is loaded in a 390 px iframe.

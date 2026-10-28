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
- Don't add `@better-auth/cli` as a dependency (it pulls Prisma and SQLite). Run it with `pnpm dlx @better-auth/cli@latest generate`.
- Zod 4: use `z.email()`, `z.uuid()` and `{ error: "…" }` (not `message`) for custom errors.

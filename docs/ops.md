# Operations

Resources, environment variables and how to re-create or rotate them. No secrets live in this file.

## Resources

| Resource        | Name                                                                    | Region / plan                                      | Dashboard                                               | Feeds                                                |
| --------------- | ----------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| GitHub          | `strange-fascinati0n/coffeemate` (private)                              | n/a                                                | https://github.com/strange-fascinati0n/coffeemate       | Vercel Git deploys, CI                               |
| Vercel          | project `coffeemate`, team `pul4ng-k4rtily4`                            | `sin1` (Singapore), Hobby                          | https://vercel.com/pul4ng-k4rtily4/coffeemate           | https://coffeemate-orcin.vercel.app                  |
| Neon            | `coffeemate-db` (project `orange-heart-95729427`)                       | AWS `ap-southeast-1` (Singapore), Free (`free_v3`) | Vercel → Storage → coffeemate-db → Open in Neon Console | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`              |
| Neon dev branch | `dev` (`br-super-heart-azsgq438`, endpoint `ep-delicate-cell-azj52afh`) | same                                               | Neon Console → Branches                                 | development `DATABASE_URL*`, `DEV_DATABASE_ENDPOINT` |

The Neon integration is connected to **Production and Preview only**. Neon's Vercel integration creates a database branch per preview deployment (`preview/<git-branch>`); delete them after using the preview path (Neon free plan: 10 branches).

## Environment variables (names only)

| Name                    | Production                            | Preview                      | Development                          | Source                       |
| ----------------------- | ------------------------------------- | ---------------------------- | ------------------------------------ | ---------------------------- |
| `DATABASE_URL`          | Neon main (pooled)                    | Neon preview branch (pooled) | Neon `dev` (pooled)                  | Neon integration / `neonctl` |
| `DATABASE_URL_UNPOOLED` | Neon main (direct)                    | Neon preview branch (direct) | Neon `dev` (direct)                  | Neon integration / `neonctl` |
| `DEV_DATABASE_ENDPOINT` | n/a                                   | n/a                          | `ep-delicate-cell-azj52afh`          | `neonctl branches create`    |
| `BETTER_AUTH_SECRET`    | generated, unique                     | generated, unique            | generated, unique                    | `crypto.randomBytes(32)`     |
| `BETTER_AUTH_URL`       | `https://coffeemate-orcin.vercel.app` | not set (uses `VERCEL_URL`)  | `http://localhost:3000`              | manual                       |
| `ADMIN_EMAILS`          | owner email                           | owner email                  | owner email + `admin@coffeemate.dev` | manual                       |
| `SEED_*`                | n/a                                   | n/a                          | `.env.local` only                    | `pnpm db:seed`               |

The integration also adds `PG*`, `POSTGRES_*` and `NEON_PROJECT_ID` to production and preview; the app doesn't use them.

`pnpm env:check` lists which names are set locally, never values.

## Provisioning commands (re-run to rebuild or rotate)

```bash
# Vercel project + Git
vercel link --yes --project coffeemate --scope pul4ng-k4rtily4
vercel git connect https://github.com/strange-fascinati0n/coffeemate --yes

# Neon via the Vercel Marketplace (owner accepts the terms once in the browser)
vercel integration add neon --name coffeemate-db --meta region=sin1 --meta auth=false \
  --billing-plan free_v3 -e production -e preview --no-env-pull

# Dev branch (after `npx neonctl auth`)
npx neonctl branches create --project-id orange-heart-95729427 --name dev

# Dev database URLs → Vercel development (values piped, never printed)
U=$(npx neonctl connection-string dev --project-id orange-heart-95729427 --pooled 2>&1 | grep -oE 'postgres(ql)?://\S+')
printf '%s' "$U" | vercel env add DATABASE_URL --environment development --yes --force
U=$(npx neonctl connection-string dev --project-id orange-heart-95729427 2>&1 | grep -oE 'postgres(ql)?://\S+')
printf '%s' "$U" | vercel env add DATABASE_URL_UNPOOLED --environment development --yes --force
printf 'ep-delicate-cell-azj52afh' | vercel env add DEV_DATABASE_ENDPOINT --environment development --yes --force

# Auth secret, one per environment (rotating signs everyone out of that environment)
node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("base64url"))' \
  | vercel env add BETTER_AUTH_SECRET --environment production --yes --force

# Local env
vercel env pull .env.local --environment=development --yes
pnpm db:migrate && pnpm db:seed   # dev branch only (guarded)
```

After changing a production or preview variable, redeploy (push a commit) so the new value is used.

## Deploy

Pushing `main` deploys to production. Vercel runs `pnpm db:migrate:deploy && pnpm build` (see `vercel.json`), so migrations apply before the new code goes live. The full runbook is written in Phase 7.

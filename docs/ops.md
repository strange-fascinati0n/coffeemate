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

## Runbook

### Deploy: production path (default until launch)

1. Work on a local `feat/<slug>` or `fix/<slug>` branch. `pnpm check` after each slice, then `pnpm verify` once (stop `pnpm dev` first; it shares `.next`).
2. `git push origin HEAD:main` (fast forward only). If it is rejected because `main` moved: `git rebase origin/main`, `pnpm check`, push again.
3. Vercel builds with `pnpm db:migrate:deploy && pnpm build`: migrations run against production first, then the build. Watch with `vercel ls --prod` (every 20 s, 10 min at most).
4. `curl https://coffeemate-orcin.vercel.app/api/health` should return `{"ok":true,"db":"up"}`. Check the feature's main route.
5. `git switch main && git pull --ff-only && git branch -d <branch>`.

If the build fails, production keeps the previous deployment: fix on the branch and push again.

### Deploy: preview path

Use it when the owner says "preview first", or when a change touches a data-changing migration, sign-in/auth, money, prices or payment rules, env vars or infrastructure.

1. `git push -u origin <branch>`. Vercel builds a preview, and the Neon integration creates a database branch for it, so the preview migrates its own copy.
2. Wait for the preview in `vercel ls`, then `vercel curl <preview-url>/api/health` (previews sit behind Vercel Deployment Protection, which stays on).
3. Send the owner the preview link and checklist, and stop.
4. On "merge": run the production path, then `git push origin --delete <branch>` and delete the preview database branch (Neon Console → Branches, or `npx neonctl branches delete <name> --project-id orange-heart-95729427`).

### At launch

1. Wipe the test data from production (orders, creations, saved locations, ledger rows, badges and test accounts) with a reviewed, one-off SQL script run by the owner in the Neon console. Keep the owner's admin account.
2. Flip the default: CLAUDE.md "Ship" and decision 23 change to **preview first**, and `main` gets branch protection with required CI.
3. Consider email verification and real OTP before opening sign-up widely (see README "Known limits").

### Roll back

- `vercel rollback` (asks for confirmation) or Vercel dashboard → Deployments → "Instant Rollback" on the last good deployment.
- Schema changes are additive only, so older code runs fine on the newer schema; no database rollback is needed. Then fix forward on a branch.

### Backups (later)

Neon's free plan keeps a short restore window (point-in-time restore from the console). For real use, add a nightly `pg_dump`:

```bash
pg_dump "$DATABASE_URL_UNPOOLED" --format=custom --no-owner --file=coffeemate-$(date +%F).dump
# restore into an empty database:
pg_restore --no-owner --dbname "$TARGET_URL" coffeemate-YYYY-MM-DD.dump
```

Run it from a scheduled job (for example a GitHub Actions workflow with the URL as a secret) and keep the dumps off Vercel.

### Rotate keys

- **Auth secret:** re-run the `BETTER_AUTH_SECRET` command above for the environment, then redeploy. Everyone in that environment is signed out.
- **Database password:** Neon Console → Roles → reset password (or `npx neonctl roles reset-password`), then update `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for that environment (the integration updates production/preview automatically) and redeploy. For dev, re-run the dev URL commands and `vercel env pull`.

### Custom domain

Example: `coffeemate.nyharobotics.com`, whose DNS is on Wix.

1. `vercel domains add coffeemate.nyharobotics.com` (or Project → Settings → Domains).
2. In Wix DNS add a **CNAME** record: host `coffeemate`, value `cname.vercel-dns.com` (use the exact value Vercel shows).
3. Wait for Vercel to show "Valid Configuration" (HTTPS is issued automatically).
4. Set `BETTER_AUTH_URL` for production to the new URL and redeploy; update CLAUDE.md "Ship" and this file.

### Neon branches and limits

- Preview branches count toward Neon's free limit of 10 branches. Delete them after each preview (see above) and check the list now and then: `npx neonctl branches list --project-id orange-heart-95729427`.
- **When free compute runs out:** Neon suspends compute for the rest of the month. `/api/health` then returns `503 {"ok":false,"db":"down"}`. Options: wait for the monthly reset, or move the integration to the Launch plan (`vercel integration` dashboard → Neon → plan). The dev branch shares the same allowance, so stop heavy local seeding first.

### Upgrade to Vercel Pro

Needed if a real shop uses CoffeeMate (Hobby is non-commercial). Create a Pro team, transfer the project (Project → Settings → Advanced → Transfer), re-check env vars, and re-link locally with `vercel link`.

### Move off Vercel

The app uses no Vercel-only APIs (`attachDatabasePool` is a no-op elsewhere), so it runs on any Node 24 host:

1. Set `output: "standalone"` in `next.config.ts` and build a Docker image (`node .next/standalone/server.js`), or run `pnpm build && pnpm start` on a VPS.
2. Copy the database: `pg_dump` from Neon (above) and `pg_restore` into the new Postgres.
3. Set the same env vars (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_EMAILS`).
4. Run `pnpm db:migrate:deploy` on every deploy before starting the new version.

---
paths:
  - "src/server/**"
  - "src/app/api/**"
  - "**/actions.ts"
---

# Security rules

- Every server action, route handler and protected page calls `requireUser()` or `requirePermission("<feature>.<action>")` from `src/server/authz.ts` first. New actions get a row in `permissions.ts` and in `permissions.test.ts`.
- Validate all input with Zod (`schema.ts`) before use. Ids from the client are checked against the signed-in user's ownership.
- Never trust client-sent prices, totals, macros or taste: recompute from the recipe on the server.
- Wallet and ledger writes (Beans, CoffeeCoins), EXP, badges and the order are written in **one transaction**; balances never go below 0 (check in SQL with a guarded update, and a CHECK constraint).
- No secrets or personal data (emails, names, phone numbers, addresses) in logs. Log ids only.
- Public error messages are generic ("Something went wrong. Try again."); details stay in server logs.
- Payments are simulated only. Never integrate a real provider, collect real credentials or use brand logos. Only the last 4 digits of a demo phone number are stored.
- Auth errors stay generic: "Email or password is incorrect."

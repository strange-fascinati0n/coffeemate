// Prints which env variables are set or missing, never their values.
import "./load-env";
import { serverEnvShape } from "../src/env.schema";

const seedNames = [
  "SEED_ADMIN_EMAIL",
  "SEED_ADMIN_PASSWORD",
  "SEED_STAFF_EMAIL",
  "SEED_STAFF_PASSWORD",
  "SEED_CUSTOMER2_EMAIL",
  "SEED_CUSTOMER2_PASSWORD",
];
const vercelOnly = new Set([
  "VERCEL_ENV",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
]);

let missingRequired = 0;
for (const [name, schema] of Object.entries(serverEnvShape)) {
  if (vercelOnly.has(name)) continue;
  const set = !!process.env[name]?.trim();
  const optional = schema.safeParse(undefined).success;
  if (!set && !optional) missingRequired++;
  const status = set ? "set    " : optional ? "unset  " : "MISSING";
  console.log(`${status}  ${name}${optional ? " (optional)" : ""}`);
}
for (const name of seedNames) {
  console.log(`${process.env[name] ? "set    " : "unset  "}  ${name} (dev seed)`);
}
if (missingRequired) process.exit(1);

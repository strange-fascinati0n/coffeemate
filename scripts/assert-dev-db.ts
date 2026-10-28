// Guard: refuses unless DATABASE_URL points at the Neon dev branch.
export type DevDbCheck = { ok: true } | { ok: false; reason: string };

type EnvLike = Record<string, string | undefined>;

export function checkDevDb(env: EnvLike): DevDbCheck {
  if (env.VERCEL || env.VERCEL_ENV) {
    return { ok: false, reason: "Running on Vercel. Dev-only scripts never run there." };
  }
  const endpoint = env.DEV_DATABASE_ENDPOINT?.trim();
  if (!endpoint) {
    return {
      ok: false,
      reason: "DEV_DATABASE_ENDPOINT is not set, so the dev branch can't be confirmed.",
    };
  }
  const url = env.DATABASE_URL;
  if (!url) return { ok: false, reason: "DATABASE_URL is not set." };
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return { ok: false, reason: "DATABASE_URL is not a valid URL." };
  }
  // Neon hosts look like ep-name-123456[-pooler].region.aws.neon.tech
  const hostEndpoint = host.split(".")[0]?.replace(/-pooler$/, "");
  if (hostEndpoint !== endpoint) {
    return {
      ok: false,
      reason: "DATABASE_URL is not the dev branch (endpoint mismatch). Refusing.",
    };
  }
  return { ok: true };
}

export function assertDevDb(env: EnvLike = process.env): void {
  const result = checkDevDb(env);
  if (!result.ok) {
    console.error(`Dev database guard: ${result.reason}`);
    process.exit(1);
  }
}

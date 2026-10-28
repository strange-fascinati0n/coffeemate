// Validated server environment; fails the build when a variable is missing.
import { createEnv } from "@t3-oss/env-nextjs";
import { describeEnvIssues, serverEnvShape } from "./env.schema";

export const env = createEnv({
  server: serverEnvShape,
  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  onValidationError: (issues) => {
    throw new Error(describeEnvIssues(issues));
  },
});

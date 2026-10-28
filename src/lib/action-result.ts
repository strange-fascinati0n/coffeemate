// Uniform return shape for server actions (no thrown errors to the client).
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

export const GENERIC_ERROR = "Something went wrong. Try again.";

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: string = GENERIC_ERROR): ActionResult<never> {
  return { ok: false, error };
}

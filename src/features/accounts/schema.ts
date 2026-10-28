// Zod schemas for sign-in, sign-up and the add-admin dialog.
import { z } from "zod";

export const CONSENT_TEXT =
  "I agree CoffeeMate may store my name, email, orders and saved addresses to run this demo app.";

const email = z.email({ error: "Enter a valid email." }).trim().toLowerCase();

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }),
});

export const signUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Enter your name." })
      .max(60, { error: "Keep it under 60 characters." }),
    email,
    password: z.string().min(8, { error: "Use at least 8 characters." }).max(128),
    confirmPassword: z.string(),
    consent: z.literal(true, { error: "Please agree to continue." }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords don't match.",
  });

export const addAdminSchema = z.object({
  name: z.string().trim().min(1, { error: "Enter a name." }).max(60),
  email,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type AddAdminInput = z.infer<typeof addAdminSchema>;

/** Maps Better Auth error codes to the app's generic, friendly wording. */
export function authErrorMessage(
  kind: "sign-in" | "sign-up",
  error: { code?: string; status?: number } | null | undefined,
): string {
  if (!error) return "Something went wrong. Try again.";
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
  if (kind === "sign-up" && error.code?.startsWith("USER_ALREADY_EXISTS")) {
    return "That email is already registered.";
  }
  if (kind === "sign-in") return "Email or password is incorrect.";
  return "Something went wrong. Try again.";
}

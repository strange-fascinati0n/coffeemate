// Sign-up page.
import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/features/accounts/components/auth-card";
import { SignUpForm } from "@/features/accounts/components/sign-up-form";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <AuthCard
      title="Create your account"
      subtitle="Build drinks, earn Beans, level up."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-brand-ink underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}

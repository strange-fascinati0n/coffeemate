// Sign-in page.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/features/accounts/components/auth-card";
import { SignInForm } from "@/features/accounts/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to keep brewing."
      footer={
        <>
          New to CoffeeMate?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-brand-ink underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthCard>
  );
}

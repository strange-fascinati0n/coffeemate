// Dev-only: sign in as a seed account for look checks (404 elsewhere).
import { NextResponse, type NextRequest } from "next/server";
import { checkDevDb } from "../../../../../scripts/assert-dev-db";
import { auth } from "@/server/auth";

const ACCOUNTS = {
  admin: ["SEED_ADMIN_EMAIL", "SEED_ADMIN_PASSWORD"],
  customer1: ["SEED_STAFF_EMAIL", "SEED_STAFF_PASSWORD"],
  customer2: ["SEED_CUSTOMER2_EMAIL", "SEED_CUSTOMER2_PASSWORD"],
} as const;

function allowed(): boolean {
  return (
    process.env.NODE_ENV === "development" && !process.env.VERCEL && checkDevDb(process.env).ok
  );
}

export async function GET(request: NextRequest) {
  if (!allowed()) return new NextResponse("Not found", { status: 404 });
  const who = request.nextUrl.searchParams.get("as") as keyof typeof ACCOUNTS | null;
  const pair = who ? ACCOUNTS[who] : undefined;
  const email = pair && process.env[pair[0]];
  const password = pair && process.env[pair[1]];
  if (!email || !password) return new NextResponse("Unknown seed account", { status: 400 });

  const signIn = await auth.api.signInEmail({
    body: { email, password },
    headers: request.headers,
    asResponse: true,
  });
  const next = request.nextUrl.searchParams.get("next") ?? "/";
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const response = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of signIn.headers.getSetCookie()) response.headers.append("set-cookie", cookie);
  return response;
}

// Home (placeholder): greets the user and shows their role.
import { SignOutButton } from "@/components/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL } from "@/features/accounts/service";
import { requireUser } from "@/server/authz";

export default async function HomePage() {
  const user = await requireUser();
  return (
    <section className="glass space-y-4 rounded-3xl border p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Hi, {user.name}</h1>
      <p className="flex items-center gap-2 text-muted-foreground">
        Signed in as{" "}
        <Badge variant={user.role === "admin" ? "default" : "secondary"}>
          {ROLE_LABEL[user.role]}
        </Badge>
      </p>
      <SignOutButton />
    </section>
  );
}

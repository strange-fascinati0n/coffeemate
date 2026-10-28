// "Make admin" / "Remove admin" button with a confirm dialog.
"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { setRoleAction } from "../actions";
import type { Role } from "../service";

export function RoleAction({
  userId,
  name,
  role,
  disabledReason,
}: {
  userId: string;
  name: string;
  role: Role;
  disabledReason: string | null;
}) {
  const [pending, start] = useTransition();
  const next: Role = role === "admin" ? "user" : "admin";
  const label = role === "admin" ? "Remove admin" : "Make admin";

  if (disabledReason) {
    return (
      <div className="flex flex-col items-stretch gap-1 sm:items-end">
        <Button
          variant="outline"
          size="sm"
          className="h-10"
          disabled
          aria-describedby={`role-${userId}`}
        >
          {label}
        </Button>
        <span id={`role-${userId}`} className="text-xs text-muted-foreground">
          {disabledReason}
        </span>
      </div>
    );
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant={role === "admin" ? "outline" : "secondary"}
          size="sm"
          className="h-10"
          disabled={pending}
        >
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {role === "admin" ? `Remove ${name} as admin?` : `Make ${name} an admin?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {role === "admin"
              ? "They keep their account and orders but lose access to the admin screens."
              : "They will see all orders, users and business metrics, and can add other admins."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              start(async () => {
                const result = await setRoleAction({ userId, role: next });
                if (result.ok)
                  toast.success(
                    role === "admin" ? `${name} is now a customer.` : `${name} is now an admin.`,
                  );
                else toast.error(result.error);
              })
            }
          >
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

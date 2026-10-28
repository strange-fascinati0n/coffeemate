// "Add admin" dialog: creates or promotes an account, shows a one-time password.
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { addAdminAction } from "../actions";
import { addAdminSchema, type AddAdminInput } from "../schema";

export function AddAdminDialog() {
  const [open, setOpen] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const form = useForm<AddAdminInput>({
    resolver: zodResolver(addAdminSchema),
    defaultValues: { name: "", email: "" },
  });
  const { errors, isSubmitting } = form.formState;

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setTempPassword(null);
      setCopied(false);
      form.reset();
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await addAdminAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (result.data.promoted) {
      toast.success(`${values.email} already had an account and is now an admin.`);
      onOpenChange(false);
      return;
    }
    setTempPassword(result.data.tempPassword);
  });

  async function copy() {
    if (!tempPassword) return;
    try {
      await navigator.clipboard.writeText(tempPassword);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy. Select the password and copy it by hand.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11">
          <UserPlus aria-hidden />
          Add admin
        </Button>
      </DialogTrigger>
      <DialogContent>
        {tempPassword ? (
          <>
            <DialogHeader>
              <DialogTitle>Admin created</DialogTitle>
              <DialogDescription>
                Share this temporary password with them privately. It is shown only once.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-xl bg-muted p-3">
              <code className="flex-1 font-mono text-base break-all select-all">
                {tempPassword}
              </code>
              <Button
                variant="outline"
                size="icon"
                className="size-11"
                onClick={copy}
                aria-label="Copy password"
              >
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              </Button>
            </div>
            <DialogFooter>
              <Button className="h-11" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <DialogHeader>
              <DialogTitle>Add an admin</DialogTitle>
              <DialogDescription>
                If the email already has an account, it is promoted and no password is created.
              </DialogDescription>
            </DialogHeader>
            <FormField
              id="admin-name"
              label="Name"
              autoComplete="off"
              error={errors.name?.message}
              {...form.register("name")}
            />
            <FormField
              id="admin-email"
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              error={errors.email?.message}
              {...form.register("email")}
            />
            <DialogFooter>
              <Button type="submit" className="h-11" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Add admin
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

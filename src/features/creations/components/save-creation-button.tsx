// "Save to My Creations" button with a name + icon sheet.
"use client";

import { BookmarkPlus, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Recipe } from "@/features/builder/catalog";
import { BADGES } from "@/features/rewards/service";
import { saveCreationAction } from "../actions";
import { NAME_MAX, nameError, normalizeName, type CreationIcon } from "../service";
import { IconPicker } from "./icon-picker";

export function SaveCreationButton({
  recipe,
  suggestedName,
}: {
  recipe: Recipe;
  suggestedName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(suggestedName.slice(0, NAME_MAX));
  const [icon, setIcon] = useState<CreationIcon>("coffee");
  const [pending, setPending] = useState(false);
  const error = nameError(name);
  const length = normalizeName(name).length;

  async function save() {
    setPending(true);
    const result = await saveCreationAction({ name, iconKey: icon, recipe });
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setOpen(false);
    toast.success(
      result.data.expEarned
        ? `Saved to My Creations. +${result.data.expEarned} EXP`
        : "Saved to My Creations.",
      { action: { label: "View", onClick: () => router.push("/creations") } },
    );
    for (const key of result.data.newBadges) {
      const b = BADGES.find((x) => x.key === key);
      if (b) toast(`Badge unlocked: ${b.name}`);
    }
  }

  return (
    <>
      <Button variant="outline" className="h-11" onClick={() => setOpen(true)}>
        <BookmarkPlus aria-hidden />
        Save to My Creations
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-md"
        >
          <SheetHeader>
            <SheetTitle>Save to My Creations</SheetTitle>
            <SheetDescription>
              Re-order it in one tap from{" "}
              <Link href="/creations" className="underline underline-offset-4">
                Mine
              </Link>
              .
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 px-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="creation-name">Name</Label>
                <span
                  className={
                    length > NAME_MAX ? "text-xs text-destructive" : "text-xs text-muted-foreground"
                  }
                >
                  {length}/{NAME_MAX}
                </span>
              </div>
              <Input
                id="creation-name"
                className="h-11 text-base"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!error}
                aria-describedby="creation-name-error"
              />
              {error ? (
                <p id="creation-name-error" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Icon</Label>
              <IconPicker value={icon} onChange={setIcon} />
            </div>
            <Button size="lg" className="h-12 w-full" disabled={!!error || pending} onClick={save}>
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Save
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

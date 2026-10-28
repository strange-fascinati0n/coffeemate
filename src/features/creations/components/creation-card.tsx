// One saved creation: Reorder, Share and a menu to rename, re-icon, archive.
"use client";

import { MoreHorizontal, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CupIllustration } from "@/components/cup-illustration";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { Recipe } from "@/features/builder/catalog";
import { nutrition } from "@/features/builder/nutrition";
import { priceRecipe } from "@/features/builder/pricing";
import { validateRecipe } from "@/features/builder/recipe";
import { tray } from "@/features/checkout/tray-store";
import { ShareImageButton } from "@/features/share/share-image-dialog";
import { formatMoney } from "@/lib/format";
import { archiveCreationAction, changeCreationIconAction, renameCreationAction } from "../actions";
import { NAME_MAX, nameError, normalizeName, type CreationIcon } from "../service";
import { CreationIconView } from "./creation-icon";
import { IconPicker } from "./icon-picker";

export type CreationView = { id: string; name: string; iconKey: string; recipe: Recipe };

export function CreationCard({ creation, level }: { creation: CreationView; level: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [dialog, setDialog] = useState<"rename" | "icon" | "archive" | null>(null);
  const [name, setName] = useState(creation.name);
  const [icon, setIcon] = useState<CreationIcon>(creation.iconKey as CreationIcon);
  const check = validateRecipe(creation.recipe, { level });
  const price = check.ok ? priceRecipe(check.recipe) : null;
  const kcal = check.ok ? nutrition(check.recipe).kcal : null;

  function reorder() {
    if (!check.ok) {
      toast("This drink needs an update");
      router.push(`/build?creation=${creation.id}&update=1`);
      return;
    }
    tray.add(creation.name, check.recipe);
    router.push("/tray");
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    start(async () => {
      const r = await action();
      if (r.ok) {
        toast.success(success);
        setDialog(null);
      } else toast.error(r.error ?? "Something went wrong. Try again.");
    });
  }

  return (
    <li className="glass flex flex-col gap-3 rounded-3xl border p-3">
      <div className="flex gap-3">
        <CupIllustration
          recipe={check.ok ? check.recipe : null}
          size={72}
          animate={false}
          idPrefix={`c-${creation.id}`}
          title={creation.name}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1">
            <p className="flex min-w-0 items-center gap-1.5 font-medium">
              <CreationIconView
                iconKey={creation.iconKey}
                className="size-4 shrink-0 text-brand-ink"
              />
              <span className="truncate">{creation.name}</span>
            </p>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mt-1 -mr-1 size-11 shrink-0"
                  aria-label={`Options for ${creation.name}`}
                >
                  <MoreHorizontal aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="min-h-11" onSelect={() => setDialog("rename")}>
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-11" onSelect={() => setDialog("icon")}>
                  Change icon
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="min-h-11 text-destructive"
                  onSelect={() => setDialog("archive")}
                >
                  Archive
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {price !== null ? formatMoney(price) : "Needs an update"}
            {kcal !== null ? ` · ${kcal} kcal` : ""}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button className="h-11" onClick={reorder} disabled={pending}>
          <RotateCcw aria-hidden />
          Reorder
        </Button>
        {check.ok ? (
          <ShareImageButton
            recipe={check.recipe}
            name={creation.name}
            level={level}
            label="Share"
          />
        ) : null}
      </div>

      <Dialog open={dialog === "rename"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename creation</DialogTitle>
            <DialogDescription>Up to {NAME_MAX} characters.</DialogDescription>
          </DialogHeader>
          <Input
            className="h-11 text-base"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Name"
          />
          <p
            className={
              normalizeName(name).length > NAME_MAX
                ? "text-xs text-destructive"
                : "text-xs text-muted-foreground"
            }
          >
            {nameError(name) ?? `${normalizeName(name).length}/${NAME_MAX}`}
          </p>
          <DialogFooter>
            <Button
              className="h-11"
              disabled={!!nameError(name) || pending}
              onClick={() => run(() => renameCreationAction(creation.id, name), "Renamed.")}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "icon"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change icon</DialogTitle>
            <DialogDescription>Pick one of 12 icons.</DialogDescription>
          </DialogHeader>
          <IconPicker value={icon} onChange={setIcon} />
          <DialogFooter>
            <Button
              className="h-11"
              disabled={pending}
              onClick={() =>
                run(() => changeCreationIconAction(creation.id, icon), "Icon changed.")
              }
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "archive"} onOpenChange={(o) => !o && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {creation.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It leaves My Creations. Past orders aren&apos;t affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => run(() => archiveCreationAction(creation.id), "Archived.")}
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

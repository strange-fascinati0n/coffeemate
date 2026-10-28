// "Saved locations" on the Me tab: list, add, edit, default, archive.
"use client";

import { Building2, GraduationCap, House, MapPin, MoreHorizontal, Plus } from "lucide-react";
import { useState, useTransition } from "react";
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
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { archiveLocationAction, setDefaultLocationAction } from "../actions";
import { canAddLocation, labelText, LIMIT_MESSAGE } from "../service";
import { LocationForm } from "./location-form";

export type LocationView = {
  id: string;
  label: "home" | "office" | "campus" | "other";
  name: string;
  addressLine: string;
  barangay: string;
  city: string;
  landmark: string | null;
  isDefault: boolean;
};

export const LABEL_ICON = {
  home: House,
  office: Building2,
  campus: GraduationCap,
  other: MapPin,
} as const;

export function LocationsSection({ locations }: { locations: LocationView[] }) {
  const [editing, setEditing] = useState<LocationView | "new" | null>(null);
  const [archiving, setArchiving] = useState<LocationView | null>(null);
  const [pending, start] = useTransition();
  const canAdd = canAddLocation(locations.length);

  return (
    <section className="glass rounded-3xl border p-4" aria-labelledby="locations-title">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="locations-title" className="font-semibold">
          Saved locations
        </h2>
        {locations.length > 0 ? (
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            onClick={() => (canAdd ? setEditing("new") : toast.error(LIMIT_MESSAGE))}
            aria-disabled={!canAdd}
          >
            <Plus aria-hidden />
            Add
          </Button>
        ) : null}
      </div>
      {!canAdd ? <p className="mb-2 text-xs text-muted-foreground">{LIMIT_MESSAGE}</p> : null}

      {locations.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">No saved addresses yet.</p>
          <Button className="h-11" onClick={() => setEditing("new")}>
            <Plus aria-hidden />
            Add address
          </Button>
        </div>
      ) : (
        <ul className="space-y-2">
          {locations.map((l) => {
            const Icon = LABEL_ICON[l.label];
            return (
              <li key={l.id} className="flex items-start gap-3 rounded-2xl bg-muted/50 p-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-brand-ink" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 font-medium">
                    <span className="break-words">{l.name}</span>
                    {l.name.toLowerCase() !== labelText(l.label).toLowerCase() ? (
                      <span className="text-xs font-normal text-muted-foreground">
                        {labelText(l.label)}
                      </span>
                    ) : null}
                    {l.isDefault ? <Badge variant="secondary">Default</Badge> : null}
                  </p>
                  <p className="text-sm break-words text-muted-foreground">
                    {l.addressLine}, {l.barangay}, {l.city}
                    {l.landmark ? ` · ${l.landmark}` : ""}
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 shrink-0"
                      aria-label={`Options for ${l.name}`}
                      disabled={pending}
                    >
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="min-h-11" onSelect={() => setEditing(l)}>
                      Edit
                    </DropdownMenuItem>
                    {!l.isDefault ? (
                      <DropdownMenuItem
                        className="min-h-11"
                        onSelect={() =>
                          start(async () => {
                            const r = await setDefaultLocationAction(l.id);
                            if (!r.ok) toast.error(r.error);
                          })
                        }
                      >
                        Make default
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem
                      className="min-h-11 text-destructive"
                      onSelect={() => setArchiving(l)}
                    >
                      Archive
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent
          side="bottom"
          className="max-h-[90dvh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-lg"
        >
          <SheetHeader>
            <SheetTitle>{editing === "new" ? "Add a delivery address" : "Edit address"}</SheetTitle>
            <SheetDescription>
              Used for delivery orders. Orders keep a copy, so later edits don&apos;t change them.
            </SheetDescription>
          </SheetHeader>
          <div className="px-4">
            {editing ? (
              <LocationForm
                key={editing === "new" ? "new" : editing.id}
                isFirst={locations.length === 0}
                initial={
                  editing === "new"
                    ? undefined
                    : {
                        ...editing,
                        landmark: editing.landmark ?? "",
                        makeDefault: editing.isDefault,
                      }
                }
                onDone={() => setEditing(null)}
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={archiving !== null} onOpenChange={(o) => !o && setArchiving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {archiving?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from your list. Past orders keep their copy of the address.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                archiving &&
                start(async () => {
                  const r = await archiveLocationAction(archiving.id);
                  if (r.ok) toast.success("Address archived.");
                  else toast.error(r.error);
                })
              }
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

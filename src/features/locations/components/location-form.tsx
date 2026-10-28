// Address form: label chips, address fields and a "make default" switch.
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { createLocationAction, updateLocationAction } from "../actions";
import { locationSchema, type LocationInput } from "../schema";
import { LABELS } from "../service";

type Props = {
  initial?: Partial<LocationInput> & { id?: string };
  /** First address is always the default, so the switch is hidden. */
  isFirst: boolean;
  onDone: (id: string | null) => void;
  submitLabel?: string;
};

export function LocationForm({ initial, isFirst, onDone, submitLabel = "Save address" }: Props) {
  const form = useForm<LocationInput>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      label: initial?.label ?? "home",
      name: initial?.name ?? "",
      addressLine: initial?.addressLine ?? "",
      barangay: initial?.barangay ?? "",
      city: initial?.city ?? "",
      landmark: initial?.landmark ?? "",
      makeDefault: initial?.makeDefault ?? false,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = initial?.id
      ? await updateLocationAction(initial.id, values)
      : await createLocationAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Address saved.");
    onDone(initial?.id ?? (result.data as { id: string } | undefined)?.id ?? null);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Label</legend>
        <Controller
          control={form.control}
          name="label"
          render={({ field }) => (
            <div role="radiogroup" className="flex flex-wrap gap-2">
              {LABELS.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  role="radio"
                  aria-checked={field.value === l.value}
                  onClick={() => field.onChange(l.value)}
                  className={cn(
                    "min-h-11 rounded-full border px-4 text-sm font-medium",
                    field.value === l.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background",
                  )}
                >
                  {l.text}
                </button>
              ))}
            </div>
          )}
        />
      </fieldset>
      <FormField
        id="loc-name"
        label="Name (e.g. Office, Dorm)"
        maxLength={30}
        autoComplete="off"
        error={errors.name?.message}
        {...form.register("name")}
      />
      <FormField
        id="loc-address"
        label="Address line"
        autoComplete="street-address"
        error={errors.addressLine?.message}
        {...form.register("addressLine")}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="loc-barangay"
          label="Barangay"
          autoComplete="address-level3"
          error={errors.barangay?.message}
          {...form.register("barangay")}
        />
        <FormField
          id="loc-city"
          label="City"
          autoComplete="address-level2"
          error={errors.city?.message}
          {...form.register("city")}
        />
      </div>
      <FormField
        id="loc-landmark"
        label="Landmark (optional)"
        autoComplete="off"
        error={errors.landmark?.message}
        {...form.register("landmark")}
      />
      {!isFirst ? (
        <Controller
          control={form.control}
          name="makeDefault"
          render={({ field }) => (
            <div className="flex min-h-11 items-center justify-between gap-3">
              <Label htmlFor="loc-default">Make this my default address</Label>
              <Switch id="loc-default" checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      ) : (
        <p className="text-xs text-muted-foreground">Your first address becomes your default.</p>
      )}
      <Button type="submit" size="lg" className="h-12 w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {submitLabel}
      </Button>
    </form>
  );
}

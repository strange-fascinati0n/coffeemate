// Row of 12 icon chips for a creation.
"use client";

import { cn } from "@/lib/utils";
import { CREATION_ICONS, type CreationIcon } from "../service";
import { ICONS } from "./creation-icon";

export function IconPicker({
  value,
  onChange,
}: {
  value: CreationIcon;
  onChange: (v: CreationIcon) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Icon" className="grid grid-cols-6 gap-2">
      {CREATION_ICONS.map((key) => {
        const Icon = ICONS[key];
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={value === key}
            aria-label={key}
            onClick={() => onChange(key)}
            className={cn(
              "flex aspect-square min-h-11 items-center justify-center rounded-xl border",
              value === key ? "border-primary bg-primary text-primary-foreground" : "bg-background",
            )}
          >
            <Icon className="size-5" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

// iOS-style macro panel: kcal, carbs, fat, protein, sugar, caffeine.
import type { Macros } from "../nutrition";

export function MacroPanel({ macros, title = "Per drink" }: { macros: Macros; title?: string }) {
  const items = [
    { label: "Calories", value: `${macros.kcal}`, unit: "kcal" },
    { label: "Carbs", value: macros.carbsG.toFixed(1), unit: "g" },
    { label: "Fat", value: macros.fatG.toFixed(1), unit: "g" },
    { label: "Protein", value: macros.proteinG.toFixed(1), unit: "g" },
    { label: "Sugar", value: macros.sugarG.toFixed(1), unit: "g" },
    { label: "Caffeine", value: `${macros.caffeineMg}`, unit: "mg" },
  ];
  return (
    <section aria-label="Nutrition" className="rounded-2xl bg-muted/60 p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium">{title}</span>
        <span className="rounded-full bg-background/70 px-2 py-0.5">Estimated</span>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {items.map((i) => (
          <div key={i.label} className="rounded-xl bg-background/70 px-2 py-2 text-center">
            <dt className="text-[11px] text-muted-foreground">{i.label}</dt>
            <dd className="text-base font-semibold tabular-nums">
              {i.value}
              <span className="ml-0.5 text-[11px] font-normal text-muted-foreground">{i.unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

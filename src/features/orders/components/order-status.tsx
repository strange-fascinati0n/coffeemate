// Status chip and the 4-step progress bar for an order.
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { statusLabel, statusSteps, type Fulfilment, type OrderStatus } from "../service";

export function StatusChip({
  status,
  fulfilment,
}: {
  status: OrderStatus;
  fulfilment: Fulfilment;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        status === "completed" ? "bg-success/15 text-success" : "bg-primary/15 text-brand-ink",
      )}
    >
      {statusLabel(status, fulfilment)}
    </span>
  );
}

export function OrderProgress({
  status,
  fulfilment,
}: {
  status: OrderStatus;
  fulfilment: Fulfilment;
}) {
  const steps = statusSteps(fulfilment);
  const current = steps.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {steps.map((s, i) => {
        const done = i <= current;
        return (
          <li
            key={s}
            className="flex flex-col gap-2"
            aria-current={i === current ? "step" : undefined}
          >
            <span
              className={cn(
                "h-2 rounded-full transition-colors duration-500",
                done ? "bg-brand" : "bg-muted",
              )}
            />
            <span
              className={cn(
                "flex items-start gap-1 text-xs leading-tight",
                done ? "font-medium" : "text-muted-foreground",
              )}
            >
              {i < current ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
              {statusLabel(s, fulfilment)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

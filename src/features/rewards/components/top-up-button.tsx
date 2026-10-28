// "Demo top-up" button: adds ₱500.00 of mock CoffeeCoins.
"use client";

import { Loader2, Plus } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import { demoTopUpAction } from "../actions";
import { DEMO_TOPUP_CENTAVOS } from "../service";

export function TopUpButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      className="h-11"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await demoTopUpAction();
          if (result.ok)
            toast.success(`Added ${formatMoney(DEMO_TOPUP_CENTAVOS)} demo CoffeeCoins.`);
          else toast.error(result.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
      Demo top-up {formatMoney(DEMO_TOPUP_CENTAVOS)}
    </Button>
  );
}

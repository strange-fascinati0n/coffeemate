// "Advance to <next status>" button for the admin order screen.
"use client";

import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { advanceOrderAction } from "../actions";

export function AdvanceButton({ orderId, label }: { orderId: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="lg"
      className="h-12"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await advanceOrderAction(orderId);
          if (r.ok) toast.success("Order updated.");
          else toast.error(r.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}

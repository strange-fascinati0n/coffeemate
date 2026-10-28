// One-time toasts after checkout: order placed, level-up, new badges.
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { BADGES } from "@/features/rewards/service";

export function ReceiptToasts() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (params.get("placed") !== "1") return;
    toast.success("Order placed. Demo payment, no real money was charged.");
    const levelUp = params.get("levelUp");
    if (levelUp) {
      const [level, ...title] = levelUp.split(":");
      toast(`Level ${level}: ${title.join(":")}!`, { duration: 6000 });
    }
    const badges = params.get("badges")?.split(",").filter(Boolean) ?? [];
    for (const key of badges) {
      const badge = BADGES.find((b) => b.key === key);
      if (badge) toast(`Badge unlocked: ${badge.name}`, { duration: 6000 });
    }
    router.replace(pathname, { scroll: false });
  }, [params, pathname, router]);

  return null;
}

// Receipt page: the stylized receipt with Save image / Share.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { ReceiptCapture } from "@/features/orders/components/receipt-capture";
import { ReceiptCard } from "@/features/orders/components/receipt-card";
import { ReceiptToasts } from "@/features/orders/components/receipt-toasts";
import { getOwnOrder } from "@/features/orders/queries";
import { getProfile } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Receipt" };

export default async function ReceiptPage({ params }: PageProps<"/orders/[id]/receipt">) {
  const user = await requirePermission("order.viewOwn");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [order, profile] = await Promise.all([getOwnOrder(user.id, id), getProfile(user.id)]);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Suspense>
        <ReceiptToasts />
      </Suspense>
      <ReceiptCapture code={order.code}>
        <ReceiptCard order={order} exp={profile.exp} />
      </ReceiptCapture>
      <div className="flex gap-2">
        <Button asChild variant="ghost" className="h-11 flex-1">
          <Link href={`/orders/${order.id}`}>Track order</Link>
        </Button>
        <Button asChild variant="ghost" className="h-11 flex-1">
          <Link href="/build">Build another</Link>
        </Button>
      </div>
    </div>
  );
}

// Tray route: the drinks waiting to be checked out.
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { TrayView } from "@/features/checkout/components/tray-view";
import { getProfile } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Tray" };

export default async function TrayPage() {
  const user = await requirePermission("order.create");
  const { levelInfo } = await getProfile(user.id);
  return (
    <>
      <PageHeader title="Your tray" />
      <TrayView level={levelInfo.level} />
    </>
  );
}

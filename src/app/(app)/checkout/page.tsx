// Checkout route: loads balances and saved addresses for the form.
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { listLocations } from "@/features/locations/queries";
import { getProfile } from "@/features/rewards/queries";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requirePermission("order.create");
  const [profile, locations] = await Promise.all([getProfile(user.id), listLocations(user.id)]);
  return (
    <>
      <PageHeader title="Checkout" />
      <CheckoutView
        level={profile.levelInfo.level}
        beans={profile.beans}
        coinsCentavos={profile.coinsCentavos}
        locations={locations}
      />
    </>
  );
}

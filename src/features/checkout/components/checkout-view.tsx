// Checkout: fulfilment, branch or address, demo payment, Beans, VAT summary.
"use client";

import { Bike, Info, Loader2, MapPin, Minus, Plus, ShieldCheck, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { priceRecipe } from "@/features/builder/pricing";
import { validateRecipe } from "@/features/builder/recipe";
import { LocationForm } from "@/features/locations/components/location-form";
import { LABEL_ICON, type LocationView } from "@/features/locations/components/locations-section";
import { labelText } from "@/features/locations/service";
import { levelDiscountPercent } from "@/features/rewards/levels";
import { BEANS_STEP } from "@/features/rewards/service";
import { formatDateTime, formatMoney, formatTime, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { placeOrderAction } from "../actions";
import {
  BRANCHES,
  canPayWithCoins,
  computeTotals,
  estimatePickup,
  initialOtp,
  normalizePhPhone,
  pickupSlots,
  submitOtp,
  type OtpState,
  type PayChoice,
} from "../service";
import { tray, useTray } from "../tray-store";

const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

function newKey() {
  return crypto.randomUUID();
}

type Props = {
  level: number;
  beans: number;
  coinsCentavos: number;
  locations: LocationView[];
};

export function CheckoutView({ level, beans, coinsCentavos, locations }: Props) {
  const router = useRouter();
  const lines = useTray();
  const hydrated = useHydrated();

  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  const [branchId, setBranchId] = useState<string>(BRANCHES[0].id);
  const [when, setWhen] = useState<"asap" | "later">("asap");
  const [slot, setSlot] = useState<string>("");
  const [locationId, setLocationId] = useState<string | null>(
    locations.find((l) => l.isDefault)?.id ?? locations[0]?.id ?? null,
  );
  const [addOpen, setAddOpen] = useState(false);
  const [choice, setChoice] = useState<PayChoice>("gcash");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpState, setOtpState] = useState<OtpState>(initialOtp);
  const [useBeans, setUseBeans] = useState(false);
  const [beansWanted, setBeansWanted] = useState(0);
  const [pending, setPending] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [now] = useState(() => new Date());

  const priced = useMemo(
    () =>
      lines.map((l) => {
        const check = validateRecipe(l.recipe, { level });
        return { ...l, valid: check.ok, unitCentavos: check.ok ? priceRecipe(check.recipe) : 0 };
      }),
    [lines, level],
  );
  const drinkCount = priced.reduce((a, l) => a + l.quantity, 0);
  const preview = computeTotals({
    lines: priced,
    level,
    fulfilment,
    beansRequested: 0,
    beansBalance: beans,
  });
  const beansApplied = useBeans ? Math.min(beansWanted, preview.beansMax) : 0;
  const totals = computeTotals({
    lines: priced,
    level,
    fulfilment,
    beansRequested: beansApplied,
    beansBalance: beans,
  });
  const eta = estimatePickup(now, drinkCount);
  const slots = pickupSlots(now, drinkCount);
  const discountPct = levelDiscountPercent(level);

  if (!hydrated) return <Skeleton className="h-96 rounded-3xl" />;
  if (placed) {
    return (
      <div
        className="glass flex items-center justify-center gap-2 rounded-3xl border p-8"
        role="status"
      >
        <Loader2 className="animate-spin" aria-hidden />
        Opening your receipt…
      </div>
    );
  }

  if (priced.length === 0) {
    return (
      <div className="glass flex flex-col items-center gap-4 rounded-3xl border p-8 text-center">
        <p className="text-lg font-medium">Your tray is empty.</p>
        <Button asChild size="lg" className="h-12">
          <Link href="/build">Build a drink</Link>
        </Button>
      </div>
    );
  }

  const invalidLines = priced.some((l) => !l.valid);
  const needsAddress = fulfilment === "delivery" && !locationId;
  const walletChoice = choice === "gcash" || choice === "maya";
  const phoneOk = !!normalizePhPhone(phone);
  const coinsShort =
    choice === "coins" && !canPayWithCoins(coinsCentavos, totals.amountDueCentavos);
  const paymentReady =
    totals.amountDueCentavos === 0 || (walletChoice ? otpState.status === "verified" : !coinsShort);
  const canPay =
    !invalidLines && !needsAddress && paymentReady && !pending && (when === "asap" || !!slot);

  function resetOtp() {
    setOtpSent(false);
    setOtp("");
    setOtpState(initialOtp);
  }

  function checkOtp() {
    const next = submitOtp(otpState, otp);
    setOtpState(next);
    if (next.status === "verified") toast.success("Number verified (demo).");
    else if (next.status === "restart") {
      toast.error("Too many wrong codes. Start again.");
      resetOtp();
    } else
      toast.error(
        `That code isn't right. ${3 - next.attempts} ${3 - next.attempts === 1 ? "try" : "tries"} left.`,
      );
  }

  async function pay() {
    const key = idempotencyKey ?? newKey();
    setIdempotencyKey(key);
    setPending(true);
    const result = await placeOrderAction({
      idempotencyKey: key,
      lines: priced.map((l) => ({ name: l.name, recipe: l.recipe, quantity: l.quantity })),
      fulfilment,
      branchId: fulfilment === "pickup" ? branchId : undefined,
      scheduledFor: fulfilment === "pickup" && when === "later" && slot ? slot : null,
      locationId: fulfilment === "delivery" ? (locationId ?? undefined) : undefined,
      payment: {
        choice,
        phone: walletChoice ? phone : undefined,
        otp: walletChoice ? otp : undefined,
      },
      beansRequested: totals.beansApplied,
      expectedAmountDueCentavos: totals.amountDueCentavos,
    });
    if (!result.ok) {
      setPending(false);
      setIdempotencyKey(null);
      toast.error(result.error);
      router.refresh();
      return;
    }
    setPlaced(true);
    tray.clear();
    const params = new URLSearchParams({ placed: "1", exp: String(result.data.expEarned) });
    if (result.data.levelUp)
      params.set("levelUp", `${result.data.levelUp.level}:${result.data.levelUp.title}`);
    if (result.data.newBadges.length) params.set("badges", result.data.newBadges.join(","));
    router.replace(`/orders/${result.data.orderId}/receipt?${params}`);
  }

  const summary = (
    <div className="space-y-2 text-sm">
      <h2 className="text-base font-semibold">Summary</h2>
      <ul className="space-y-1">
        {priced.map((l) => (
          <li key={l.id} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {l.quantity} × {l.name}
            </span>
            <span className="shrink-0 tabular-nums">
              {formatMoney(l.unitCentavos * l.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <div className="space-y-1 border-t pt-2">
        <Row
          label={`Drinks subtotal · ${plural(drinkCount, "drink")}`}
          value={formatMoney(totals.itemsSubtotalCentavos)}
        />
        {discountPct > 0 ? (
          <Row
            label={`Level perk −${discountPct}%`}
            value={`−${formatMoney(totals.levelDiscountCentavos)}`}
          />
        ) : null}
        {fulfilment === "delivery" ? (
          <Row label="Delivery fee" value={formatMoney(totals.deliveryFeeCentavos)} />
        ) : null}
        <Row label="Total" value={formatMoney(totals.totalCentavos)} strong />
        <p className="text-xs text-muted-foreground tabular-nums">
          VATable sales {formatMoney(totals.vatableSalesCentavos)} / VAT 12%{" "}
          {formatMoney(totals.vatCentavos)}
        </p>
        {totals.beansApplied > 0 ? (
          <Row
            label={`Coffee Beans (${totals.beansApplied})`}
            value={`−${formatMoney(totals.beansValueCentavos)}`}
          />
        ) : null}
        <Row label="Amount due" value={formatMoney(totals.amountDueCentavos)} strong />
      </div>
    </div>
  );

  const payButton = (
    <Button size="lg" className="h-12 w-full text-base" disabled={!canPay} onClick={pay}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      Pay {formatMoney(totals.amountDueCentavos)}
    </Button>
  );

  return (
    <div className="grid gap-4 pb-28 lg:grid-cols-[1fr_360px] lg:items-start lg:pb-0">
      <div className="space-y-4">
        {/* Fulfilment */}
        <section className="glass space-y-3 rounded-3xl border p-4" aria-labelledby="fulfil-title">
          <h2 id="fulfil-title" className="font-semibold">
            Fulfilment
          </h2>
          <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
            {(
              [
                ["pickup", "Pick-up", Store],
                ["delivery", "Delivery", Bike],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={fulfilment === value}
                onClick={() => setFulfilment(value)}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium",
                  fulfilment === value ? "bg-card-solid shadow-sm" : "text-muted-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>

          {fulfilment === "pickup" ? (
            <div className="space-y-3">
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Branch</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {BRANCHES.map((b) => (
                    <label
                      key={b.id}
                      className={cn(
                        "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border p-3",
                        branchId === b.id && "border-primary bg-primary/10",
                      )}
                    >
                      <input
                        type="radio"
                        name="branch"
                        className="size-4 accent-[var(--brand)]"
                        checked={branchId === b.id}
                        onChange={() => setBranchId(b.id)}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{b.name}</span>
                        <span className="block text-xs text-muted-foreground">{b.area}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="mb-1.5 text-sm font-medium">When</legend>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="when"
                    className="size-4 accent-[var(--brand)]"
                    checked={when === "asap"}
                    onChange={() => setWhen("asap")}
                  />
                  <span className="text-sm">
                    As soon as possible · ready by <b className="tabular-nums">{formatTime(eta)}</b>
                  </span>
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="when"
                    className="size-4 accent-[var(--brand)]"
                    checked={when === "later"}
                    onChange={() => setWhen("later")}
                  />
                  <span className="text-sm">Schedule for later</span>
                </label>
                {when === "later" ? (
                  <select
                    aria-label="Pick-up time"
                    className="h-11 w-full rounded-xl border bg-background px-3 text-base"
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                  >
                    <option value="">Choose a time</option>
                    {slots.map((s) => (
                      <option key={s.toISOString()} value={s.toISOString()}>
                        {formatDateTime(s)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </fieldset>
            </div>
          ) : (
            <div className="space-y-2">
              {locations.length === 0 ? (
                <p className="rounded-2xl bg-muted/60 p-3 text-sm">
                  Add a delivery address to continue.
                </p>
              ) : (
                <fieldset className="space-y-2">
                  <legend className="mb-1.5 text-sm font-medium">Deliver to</legend>
                  {locations.map((l) => {
                    const Icon = LABEL_ICON[l.label];
                    return (
                      <label
                        key={l.id}
                        className={cn(
                          "flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border p-3",
                          locationId === l.id && "border-primary bg-primary/10",
                        )}
                      >
                        <input
                          type="radio"
                          name="location"
                          className="mt-1 size-4 accent-[var(--brand)]"
                          checked={locationId === l.id}
                          onChange={() => setLocationId(l.id)}
                        />
                        <Icon className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden />
                        <span className="min-w-0 text-sm">
                          <span className="block font-medium break-words">
                            {l.name}{" "}
                            {l.name.toLowerCase() !== labelText(l.label).toLowerCase() ? (
                              <span className="font-normal text-muted-foreground">
                                · {labelText(l.label)}
                              </span>
                            ) : null}
                          </span>
                          <span className="block break-words text-muted-foreground">
                            {l.addressLine}, {l.barangay}, {l.city}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              )}
              <Button variant="outline" className="h-11" onClick={() => setAddOpen(true)}>
                <MapPin aria-hidden />
                Add address
              </Button>
            </div>
          )}
        </section>

        {/* Payment */}
        <section className="glass space-y-3 rounded-3xl border p-4" aria-labelledby="pay-title">
          <h2 id="pay-title" className="font-semibold">
            Payment
          </h2>
          <p className="flex items-center gap-2 rounded-2xl bg-gold/15 px-3 py-2 text-sm font-medium text-gold-ink">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            Demo payment, no real money is charged.
          </p>
          <div role="radiogroup" aria-label="Payment method" className="grid gap-2 sm:grid-cols-3">
            {(
              [
                ["gcash", "GCash (demo)", "E-wallet"],
                ["maya", "Maya (demo)", "E-wallet"],
                ["coins", "CoffeeCoins", `Balance ${formatMoney(coinsCentavos)}`],
              ] as const
            ).map(([value, label, sub]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={choice === value}
                onClick={() => {
                  setChoice(value);
                  resetOtp();
                }}
                className={cn(
                  "flex min-h-14 flex-col items-start justify-center rounded-2xl border px-3 text-left",
                  choice === value && "border-primary bg-primary/10",
                )}
              >
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{sub}</span>
              </button>
            ))}
          </div>

          {walletChoice && totals.amountDueCentavos > 0 ? (
            <div className="space-y-3 rounded-2xl bg-muted/50 p-3">
              {otpState.status === "verified" ? (
                <p className="flex items-center gap-2 text-sm font-medium text-success">
                  <ShieldCheck className="size-4" aria-hidden /> Number ending{" "}
                  {phone.replace(/\D/g, "").slice(-4)} verified (demo)
                </p>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="pay-phone">Mobile number</Label>
                    <div className="flex gap-2">
                      <Input
                        id="pay-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="09XX XXX XXXX"
                        className="h-11 text-base"
                        value={phone}
                        disabled={otpSent}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                      <Button
                        className="h-11 shrink-0"
                        disabled={!phoneOk || otpSent}
                        onClick={() => setOtpSent(true)}
                      >
                        Send OTP
                      </Button>
                    </div>
                    {phone && !phoneOk ? (
                      <p className="text-xs text-destructive">Use 09XXXXXXXXX or +639XXXXXXXXX.</p>
                    ) : null}
                  </div>
                  {otpSent ? (
                    <div className="space-y-2">
                      <p className="flex items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-sm">
                        <Info className="size-4 shrink-0" aria-hidden />
                        Demo OTP: <b className="font-mono tracking-widest">123456</b> (no SMS is
                        sent)
                      </p>
                      <Label htmlFor="pay-otp">6-digit code</Label>
                      <div className="flex gap-2">
                        <Input
                          id="pay-otp"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          className="h-11 font-mono text-base tracking-widest"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        />
                        <Button
                          className="h-11 shrink-0"
                          disabled={otp.length !== 6}
                          onClick={checkOtp}
                        >
                          Verify
                        </Button>
                      </div>
                      <Button variant="link" className="h-auto p-0 text-sm" onClick={resetOtp}>
                        Change number
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          ) : null}

          {choice === "coins" ? (
            coinsShort ? (
              <p className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                Not enough CoffeeCoins. Top up or choose an e-wallet.{" "}
                <Link href="/me" className="font-medium underline underline-offset-4">
                  Demo top-up
                </Link>
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pays from your demo wallet. Demo wallet, not real money.
              </p>
            )
          ) : null}

          {/* Beans */}
          <div className="space-y-2 border-t pt-3">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <Label htmlFor="use-beans" className="flex flex-col items-start gap-0.5">
                <span>Use Coffee Beans</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {beans === 0 ? "No Beans yet." : `You have ${beans} · 1 Bean = ₱0.50`}
                </span>
              </Label>
              <Switch
                id="use-beans"
                checked={useBeans}
                disabled={beans === 0 || preview.beansMax === 0}
                onCheckedChange={(v) => {
                  setUseBeans(v);
                  setBeansWanted(v ? preview.beansMax : 0);
                }}
              />
            </div>
            {useBeans ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11 rounded-full"
                    aria-label="Fewer Beans"
                    disabled={totals.beansApplied <= 0}
                    onClick={() => setBeansWanted(Math.max(0, totals.beansApplied - BEANS_STEP))}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <span className="w-12 text-center font-medium tabular-nums">
                    {totals.beansApplied}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-11 rounded-full"
                    aria-label="More Beans"
                    disabled={totals.beansApplied >= preview.beansMax}
                    onClick={() =>
                      setBeansWanted(Math.min(preview.beansMax, totals.beansApplied + BEANS_STEP))
                    }
                  >
                    <Plus aria-hidden />
                  </Button>
                </div>
                <span className="text-sm text-muted-foreground">
                  {totals.beansApplied >= preview.beansMax
                    ? "Beans can cover up to half"
                    : `−${formatMoney(totals.beansValueCentavos)}`}
                </span>
              </div>
            ) : null}
          </div>
        </section>

        <section className="glass rounded-3xl border p-4 lg:hidden">{summary}</section>
      </div>

      {/* Desktop summary column */}
      <aside className="glass hidden space-y-4 rounded-3xl border p-4 lg:sticky lg:top-20 lg:block">
        {summary}
        {needsAddress ? (
          <p className="text-sm text-muted-foreground">Add a delivery address to continue.</p>
        ) : null}
        {payButton}
      </aside>

      {/* Phone sticky pay */}
      <div className="glass fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t px-4 py-3 md:bottom-0 md:pl-60 lg:hidden">
        {needsAddress ? (
          <p className="mb-2 text-center text-xs text-muted-foreground">
            Add a delivery address to continue.
          </p>
        ) : null}
        {payButton}
      </div>

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[90dvh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-lg"
        >
          <SheetHeader>
            <SheetTitle>Add a delivery address</SheetTitle>
            <SheetDescription>Saved to your places for next time.</SheetDescription>
          </SheetHeader>
          <div className="px-4">
            <LocationForm
              isFirst={locations.length === 0}
              submitLabel="Save and use this address"
              onDone={(id) => {
                setAddOpen(false);
                if (id) setLocationId(id);
                router.refresh();
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-3", strong && "text-base font-semibold")}>
      <span className={cn(!strong && "text-muted-foreground")}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

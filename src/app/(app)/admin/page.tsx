// Admin dashboard: orders, revenue, where they come from, what's in them.
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import {
  BarList,
  ChartCard,
  Columns,
  SplitBar,
  StatTile,
} from "@/features/admin/components/charts";
import { getDashboard } from "@/features/admin/queries";
import { hourLabel, parseRange, percent, RANGES, shortDay } from "@/features/admin/service";
import { DAIRY_META, FOAM_META, SYRUP_META, TOPPING_META } from "@/features/builder/catalog";
import { branchName, PAYMENT_LABEL } from "@/features/checkout/service";
import { labelText } from "@/features/locations/service";
import { BADGES } from "@/features/rewards/service";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requirePermission } from "@/server/authz";

export const metadata: Metadata = { title: "Admin" };

const ADDON_LABEL: Record<string, string> = Object.fromEntries([
  ...Object.entries(SYRUP_META).map(([k, v]) => [k, `${v.label} syrup`]),
  ...Object.entries(FOAM_META).map(([k, v]) => [k, v.label]),
  ...Object.entries(TOPPING_META).map(([k, v]) => [k, v.label]),
]);

const ml = (v: number) => `${Math.round(v)} ml`;

export default async function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  await requirePermission("admin.dashboard");
  const range = parseRange((await searchParams).range);
  const d = await getDashboard(range);
  const noOrders = d.kpi.orders === 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="All times in Asia/Manila. Demo data." />
      <nav aria-label="Date range" className="mb-4 flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <Link
            key={r.id}
            href={`/admin?range=${r.id}`}
            aria-current={range === r.id ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-full border px-4 text-sm font-medium",
              range === r.id
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-background",
            )}
          >
            {r.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Orders"
          value={d.kpi.orders.toLocaleString("en-PH")}
          hint={`${d.drinks} drinks`}
        />
        <StatTile
          label="Revenue (gross)"
          value={formatMoney(d.kpi.gross)}
          hint={`VATable ${formatMoney(d.kpi.vatable)}`}
        />
        <StatTile label="VAT 12%" value={formatMoney(d.kpi.vat)} />
        <StatTile label="Average order" value={noOrders ? "—" : formatMoney(d.kpi.aov)} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2 lg:items-start">
        <ChartCard title="Orders per day" empty={noOrders}>
          <Columns
            points={d.perDay.map((p) => ({ label: shortDay(p.day), value: p.value }))}
            labelEvery={Math.max(1, Math.ceil(d.perDay.length / 7))}
          />
        </ChartCard>
        <ChartCard title="Peak hours" empty={noOrders}>
          <Columns
            points={d.peakHours.map((h) => ({ label: hourLabel(h.hour), value: h.value }))}
            labelEvery={3}
          />
        </ChartCard>

        <ChartCard title="Pick-up vs delivery" empty={noOrders}>
          <SplitBar
            parts={["pickup", "delivery"].map((k) => ({
              label: k === "pickup" ? "Pick-up" : "Delivery",
              value: d.fulfilment.find((f) => f.key === k)?.value ?? 0,
            }))}
          />
        </ChartCard>
        <ChartCard title="Payment methods" empty={noOrders}>
          <SplitBar
            parts={d.payment.map((p) => ({ label: PAYMENT_LABEL[p.key] ?? p.key, value: p.value }))}
          />
          <p className="mt-3 text-xs text-muted-foreground">
            Beans redeemed:{" "}
            <b className="tabular-nums">{d.kpi.beansRedeemed.toLocaleString("en-PH")}</b> (
            {formatMoney(d.kpi.beansRedeemed * 50)})
          </p>
        </ChartCard>

        <ChartCard title="Delivery by city" empty={d.byCity.length === 0}>
          <BarList rows={d.byCity.map((c) => ({ label: c.key, value: c.value }))} />
        </ChartCard>
        <ChartCard title="Pick-up by branch" empty={d.byBranch.length === 0}>
          <BarList rows={d.byBranch.map((b) => ({ label: branchName(b.key), value: b.value }))} />
        </ChartCard>
        <ChartCard title="Delivery by address label" empty={d.byLabel.length === 0}>
          <SplitBar parts={d.byLabel.map((l) => ({ label: labelText(l.key), value: l.value }))} />
        </ChartCard>

        <ChartCard title="Top toppings, foams and syrups" empty={d.addOns.length === 0}>
          <BarList
            rows={d.addOns.slice(0, 8).map((a) => ({
              label: ADDON_LABEL[a.key] ?? a.key,
              value: Math.round(a.share * 100),
              sub: `${Math.round(a.units)} ${a.unit === "dash" ? "dashes" : a.unit}`,
            }))}
            display={(v) => `${v}% of drinks`}
          />
        </ChartCard>

        <ChartCard title="Average base settings per drink" empty={d.drinks === 0}>
          <dl className="mb-3 grid grid-cols-3 gap-2 text-center">
            {[
              ["Water", ml(d.baseSettings.overall.water)],
              [
                "Concentrate",
                `${ml(d.baseSettings.overall.concentrate)} (${(d.baseSettings.overall.concentrate / 30).toFixed(1)} shots)`,
              ],
              ["Syrup", ml(d.baseSettings.overall.syrup)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-muted/60 p-2">
                <dt className="text-[11px] text-muted-foreground">{k}</dt>
                <dd className="text-sm font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mb-1 text-xs font-medium">Average milk when used</p>
          <BarList
            rows={d.baseSettings.dairy.map((m) => ({
              label: DAIRY_META[m.key as keyof typeof DAIRY_META]?.label ?? m.key,
              value: Math.round(m.avgMl),
              sub: `${m.drinks} drinks`,
            }))}
            display={ml}
          />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <caption className="sr-only">Average water and concentrate by category</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 text-left font-medium">Category</th>
                  <th className="py-1 text-right font-medium">Drinks</th>
                  <th className="py-1 text-right font-medium">Water</th>
                  <th className="py-1 text-right font-medium">Concentrate</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {d.baseSettings.byCategory.map((c) => (
                  <tr key={c.label} className="border-t">
                    <td className="py-1">{c.label}</td>
                    <td className="py-1 text-right">{c.drinks}</td>
                    <td className="py-1 text-right">{c.drinks ? ml(c.water) : "—"}</td>
                    <td className="py-1 text-right">{c.drinks ? ml(c.concentrate) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard title="Most popular presets" empty={d.presets.length === 0}>
          <BarList
            rows={d.presets.map((p) => ({ label: p.name, value: p.drinks }))}
            display={(v) => `${v} drinks`}
          />
          <p className="mt-3 mb-1 text-xs font-medium">By category</p>
          <SplitBar parts={d.categories.map((c) => ({ label: c.key, value: c.value }))} />
        </ChartCard>

        <ChartCard title="Average macros per drink" empty={d.drinks === 0}>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Calories", `${d.avgMacros.kcal} kcal`],
              ["Sugar", `${d.avgMacros.sugar.toFixed(1)} g`],
              ["Caffeine", `${d.avgMacros.caffeine} mg`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-muted/60 p-3">
                <dt className="text-[11px] text-muted-foreground">{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </ChartCard>

        <ChartCard title="Customers" empty={d.kpi.totalUsers === 0}>
          <dl className="mb-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-muted/60 p-3">
              <dt className="text-[11px] text-muted-foreground">Repeat-customer rate</dt>
              <dd className="font-semibold tabular-nums">
                {noOrders ? "—" : percent(d.repeatRate, 1)}
              </dd>
            </div>
            <div className="rounded-xl bg-muted/60 p-3">
              <dt className="text-[11px] text-muted-foreground">Accounts</dt>
              <dd className="font-semibold tabular-nums">{d.kpi.totalUsers}</dd>
            </div>
          </dl>
          <p className="mb-1 text-xs font-medium">New sign-ups per week</p>
          {d.signups.length ? (
            <Columns
              points={d.signups.map((s) => ({ label: shortDay(s.key), value: s.value }))}
              height={80}
            />
          ) : (
            <p className="text-sm text-muted-foreground">No data yet</p>
          )}
        </ChartCard>

        <ChartCard title="Level distribution" empty={d.kpi.totalUsers === 0}>
          <Columns points={d.levels.map((l) => ({ label: l.key, value: l.value }))} height={100} />
        </ChartCard>

        <ChartCard title="Badge unlocks" empty={d.badges.length === 0}>
          <BarList
            rows={d.badges.map((b) => ({
              label: BADGES.find((x) => x.key === b.key)?.name ?? b.key,
              value: b.value,
            }))}
          />
        </ChartCard>
      </div>
    </>
  );
}

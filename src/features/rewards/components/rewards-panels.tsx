// Me-tab panels: wallet balances, badge grid and recent ledger.
import {
  Award,
  Bean,
  Coins,
  FlaskConical,
  Leaf,
  Lock,
  PiggyBank,
  Sprout,
  Trophy,
} from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BADGES, beansValueCentavos, LEDGER_LABEL } from "../service";
import { TopUpButton } from "./top-up-button";

const BADGE_ICON = {
  mad_chemist: FlaskConical,
  autumn_purist: Leaf,
  keto_king: Sprout,
  first_sip: Award,
  bean_counter: PiggyBank,
  recipe_collector: Trophy,
} as const;

export function WalletPanel({ beans, coinsCentavos }: { beans: number; coinsCentavos: number }) {
  return (
    <section className="glass rounded-3xl border p-4" aria-labelledby="wallet-title">
      <h2 id="wallet-title" className="mb-3 font-semibold">
        Wallet
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-muted/60 p-3">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Bean className="size-4" aria-hidden /> Coffee Beans
          </p>
          <p className="text-2xl font-semibold tabular-nums">{beans.toLocaleString("en-PH")}</p>
          <p className="text-xs text-muted-foreground">
            Worth {formatMoney(beansValueCentavos(beans))} · 1 Bean = ₱0.50
          </p>
        </div>
        <div className="rounded-2xl bg-muted/60 p-3">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Coins className="size-4" aria-hidden /> CoffeeCoins
          </p>
          <p className="text-2xl font-semibold tabular-nums">{formatMoney(coinsCentavos)}</p>
          <p className="text-xs text-muted-foreground">Demo wallet, not real money</p>
        </div>
      </div>
      <div className="mt-3">
        <TopUpButton />
      </div>
    </section>
  );
}

export function BadgeGrid({ unlocked }: { unlocked: Map<string, Date> }) {
  return (
    <section className="glass rounded-3xl border p-4" aria-labelledby="badges-title">
      <h2 id="badges-title" className="mb-3 font-semibold">
        Badges{" "}
        <span className="text-sm font-normal text-muted-foreground">
          {unlocked.size} of {BADGES.length}
        </span>
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BADGES.map((b) => {
          const at = unlocked.get(b.key);
          const Icon = BADGE_ICON[b.key];
          return (
            <li
              key={b.key}
              className={cn(
                "flex flex-col gap-1 rounded-2xl border p-3",
                at ? "border-gold/50 bg-gold/10" : "bg-muted/40 opacity-75",
              )}
            >
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-full",
                  at ? "bg-gold text-[#451a03]" : "bg-muted text-muted-foreground grayscale",
                )}
              >
                {at ? (
                  <Icon className="size-5" aria-hidden />
                ) : (
                  <Lock className="size-4" aria-hidden />
                )}
              </span>
              <span className="text-sm leading-tight font-medium">{b.name}</span>
              <span className="text-xs text-muted-foreground">
                {at ? `Unlocked ${formatDate(at)}` : b.hint}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type LedgerRow = {
  id: string;
  currency: "beans" | "coins";
  delta: number;
  reason: string;
  createdAt: Date;
};

export function LedgerList({ rows }: { rows: LedgerRow[] }) {
  return (
    <section className="glass rounded-3xl border p-4" aria-labelledby="ledger-title">
      <h2 id="ledger-title" className="mb-2 font-semibold">
        Recent activity
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing yet. Place your first order.</p>
      ) : (
        <ul className="divide-y text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate">{LEDGER_LABEL[r.reason] ?? r.reason}</p>
                <p className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 font-medium tabular-nums",
                  r.delta > 0 ? "text-success" : "text-foreground",
                )}
              >
                {r.delta > 0 ? "+" : "−"}
                {r.currency === "beans"
                  ? `${Math.abs(r.delta)} Beans`
                  : formatMoney(Math.abs(r.delta))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

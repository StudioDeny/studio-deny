// The customer's loyalty status on their account page: member or not (and
// what it takes to join), tier, points, progress to the next tier, and the
// % off each tier gives. Same rules as checkout (src/lib/loyalty.ts, and
// customer_loyalty_discount() on the server).
import { formatINR } from "@/context/CartContext";
import { TIERS, isLoyaltyMember, pointsFromOrders, qualifyingOrderValue, tierFor } from "@/lib/loyalty";
import type { Order } from "@/lib/orders";
import type { LoyaltySettings } from "@/lib/settings";

function Bar({ value }: { value: number }) {
  return (
    <div className="h-1.5 rounded-full bg-black/[0.07] mt-2.5 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <div className="h-full rounded-full bg-zinc-950 transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}

export function LoyaltyCard({ orders, settings }: { orders: Order[]; settings: LoyaltySettings }) {
  const member = isLoyaltyMember(orders, settings.entryThreshold);
  const points = pointsFromOrders(orders, settings.rupeesPerEarnedPoint, settings.entryThreshold);
  const tier = tierFor(points);
  const next = TIERS[TIERS.findIndex((t) => t.name === tier.name) + 1];
  const pct = settings.discount[tier.name] ?? 0;
  const biggest = qualifyingOrderValue(orders);

  return (
    <div className="rounded-2xl border border-black/8 bg-white/85 backdrop-blur-md shadow-2xs overflow-hidden grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="p-6 md:p-7 border-b md:border-b-0 md:border-r border-black/8">
        {member ? (
          <>
            <div className="text-mono text-[10px] tracking-[0.24em] text-zinc-400 uppercase">YOUR TIER</div>
            <div className="font-medium tracking-[-0.02em] text-3xl sm:text-4xl text-zinc-950 mt-1">{tier.name}</div>
            <div className="text-mono text-xs mt-2 text-zinc-600">
              <span className="font-semibold text-zinc-950">{points.toLocaleString("en-IN")}</span> POINTS
              {pct > 0 && <span className="text-zinc-500"> · {pct}% OFF EVERY ORDER</span>}
            </div>
            <div className="mt-5">
              {next ? (
                <>
                  <div className="text-xs text-zinc-500">
                    {(next.min - points).toLocaleString("en-IN")} more points to <span className="text-zinc-950 font-medium">{next.name}</span>
                    {(settings.discount[next.name] ?? 0) > pct && ` (${settings.discount[next.name]}% off)`}
                  </div>
                  <Bar value={(points - tier.min) / (next.min - tier.min)} />
                </>
              ) : (
                <div className="text-xs text-zinc-500">You&apos;re at the top tier.</div>
              )}
            </div>
            <p className="text-xs text-zinc-500 mt-4 leading-relaxed">
              You earn 1 point for every {formatINR(settings.rupeesPerEarnedPoint)} you spend. Your discount is applied automatically at checkout.
            </p>
          </>
        ) : (
          <>
            <div className="text-mono text-[10px] tracking-[0.24em] text-zinc-400 uppercase">STATUS</div>
            <div className="font-medium tracking-[-0.02em] text-2xl sm:text-3xl text-zinc-950 mt-1 uppercase">Not a member yet</div>
            {settings.entryThreshold > 0 ? (
              <>
                <p className="text-xs sm:text-sm text-zinc-600 mt-2">
                  Place one order of <span className="font-medium text-zinc-950">{formatINR(settings.entryThreshold)}</span> or more to join.
                </p>
                <div className="mt-5">
                  <div className="text-xs text-zinc-500">
                    Your biggest order so far: <span className="text-zinc-950 font-medium">{formatINR(biggest)}</span>
                  </div>
                  <Bar value={biggest / settings.entryThreshold} />
                </div>
              </>
            ) : (
              <p className="text-xs sm:text-sm text-zinc-600 mt-2">Place your first order to join.</p>
            )}
            <p className="text-xs text-zinc-500 mt-4 leading-relaxed">
              Members earn 1 point for every {formatINR(settings.rupeesPerEarnedPoint)} spent and unlock a discount on every order as they move up.
            </p>
          </>
        )}
      </div>

      <div className="p-6 md:p-7">
        <div className="text-mono text-[10px] tracking-[0.24em] text-zinc-400 uppercase mb-3.5">TIERS</div>
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {TIERS.map((t) => {
            const current = member && t.name === tier.name;
            return (
              <li
                key={t.name}
                aria-current={current ? "step" : undefined}
                className={`rounded-xl border p-3.5 transition-colors ${current ? "border-zinc-950 bg-zinc-950 text-white shadow-xs" : "border-black/8 bg-white text-zinc-900"}`}
              >
                <div className="text-mono text-[10px] tracking-[0.18em] font-semibold uppercase">{t.name}</div>
                <div className={`text-[11px] mt-1 ${current ? "text-white/70" : "text-zinc-500"}`}>
                  {t.min === 0 ? "On joining" : `${t.min.toLocaleString("en-IN")}+ pts`}
                </div>
                <div className="font-medium tracking-tight text-xl mt-2.5">{settings.discount[t.name] ?? 0}%</div>
                <div className={`text-xs text-mono tracking-widest ${current ? "opacity-80" : "text-muted-foreground"}`}>OFF</div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSnapshot } from "@/lib/useSnapshot";
import { lmsrPrice } from "@/lib/lmsr";
import TradePanel from "@/components/TradePanel";
import TradeTape from "@/components/TradeTape";
import LiveCountdown from "@/components/LiveCountdown";
import { timeUntil, formatTimeIST } from "@/lib/format";
import { getOutcomeColor } from "@/lib/colors";
import { getCategoryLabel } from "@/lib/categories";
import { LoadingLogo } from "@/components/Logo";
import type { Market, Outcome, Snapshot, SnapshotOutcome } from "@/lib/types";
import type { ChartRow } from "@/components/PriceChart";

// Recharts is a sizeable dependency and only this component needs it —
// split it into its own chunk so it doesn't add to the JS every market
// page visit has to parse before anything else renders. `ssr: false`
// keeps it off the server-render path entirely; the loading fallback
// matches PriceChart's own internal skeleton so there's no visible seam.
const PriceChart = dynamic(() => import("@/components/PriceChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center border-2 border-white bg-black p-4 shadow-brutal">
      <LoadingLogo label="Loading chart…" />
    </div>
  ),
});

type InitialUser = {
  userId: string | null;
  balance: number | null;
  holdings: Record<string, number>;
};

export default function MarketDetail({
  market,
  outcomes,
  initialSnapshot,
  initialUser,
  parentMarket,
  parentOutcomes,
}: {
  market: Market;
  outcomes: Outcome[];
  initialSnapshot?: Snapshot;
  initialUser?: InitialUser;
  /** Set only when `market` is a Live Round — the headline race it tracks. */
  parentMarket?: Market;
  parentOutcomes?: Outcome[];
}) {
  const { snapshot } = useSnapshot(initialSnapshot);

  const [priceOverride, setPriceOverride] = useState<{ outcomeId: string; price: number } | null>(
    null
  );
  const [lastSnapshotAt, setLastSnapshotAt] = useState(snapshot?.generated_at);
  if (snapshot?.generated_at !== lastSnapshotAt) {
    setLastSnapshotAt(snapshot?.generated_at);
    setPriceOverride(null);
  }

  // Odds-scrubbing: PriceChart reports the hovered point (or null on
  // mouse-leave) up here, so the candidate summary tiles above the chart
  // track whatever moment the cursor is over instead of only ever showing
  // the live price. Uses the chart's own already-fetched trade-history
  // replay — no new data, no new requests.
  const [scrubRow, setScrubRow] = useState<ChartRow | null>(null);

  const snapMarket = snapshot?.markets.find((m) => m.slug === market.slug);
  const baseOutcomes: SnapshotOutcome[] =
    snapMarket?.outcomes ??
    outcomes.map((o, i) => ({
      id: o.id,
      label: o.label,
      price: lmsrPrice(outcomes.map((x) => x.q), market.b, i),
      q: o.q,
    }));
  const liveOutcomes = baseOutcomes.map((o) =>
    priceOverride && o.id === priceOverride.outcomeId ? { ...o, price: priceOverride.price } : o
  );

  const displayOutcomes = scrubRow
    ? liveOutcomes.map((o) => ({
        ...o,
        price: typeof scrubRow[o.id] === "number" ? scrubRow[o.id] : o.price,
      }))
    : liveOutcomes;

  const categoryLabel = getCategoryLabel(market);

  // Live Round markets resolve off the parent race's TWAP, not off their
  // own price — showing what's actually happening there alongside the
  // round's own chart is the whole point of this block. No snapshot
  // lookup needed: parentOutcomes came straight from the DB server-side,
  // same fallback math baseOutcomes uses above.
  const parentOutcomesWithPrice: SnapshotOutcome[] | undefined = parentMarket && parentOutcomes
    ? parentOutcomes.map((o, i) => ({
        id: o.id,
        label: o.label,
        price: lmsrPrice(parentOutcomes.map((x) => x.q), parentMarket.b, i),
        q: o.q,
      }))
    : undefined;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4">
      {/* Header Bar */}
      <div className="border-b-2 border-white pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {categoryLabel && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan">
              {categoryLabel}
            </span>
          )}
          {market.status === "open" && parentMarket ? (
            // Round markets live for 5 minutes — minute-granularity
            // timeUntil() below is too coarse to feel "live" here.
            <span className="flex items-baseline gap-1.5 font-mono text-xs font-bold uppercase text-steel">
              <span>Closes in</span>
              <LiveCountdown closesAt={market.closes_at} className="tabular-nums text-foreground" />
              <span className="text-[10px] font-normal normal-case tabular-nums text-steel/60">
                ({formatTimeIST(market.closes_at)})
              </span>
            </span>
          ) : (
            <span className="font-mono text-xs font-bold uppercase text-steel">
              {market.status === "open" ? `Closes in ${timeUntil(market.closes_at)}` : `Status: ${market.status}`}
            </span>
          )}
        </div>
        <h1 className="mt-1 text-xl font-bold uppercase tracking-tight text-foreground">
          {market.question}
        </h1>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Column: Odds, Chart, Details, Tape */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          {/* Candidate Odds Summary — scrubs with the chart hover */}
          <div>
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase text-steel">
              <span>Candidate Odds</span>
              {scrubRow && (
                <span className="text-violet">
                  AS OF {new Date(scrubRow.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {displayOutcomes.map((o, idx) => {
                const pct = Math.round(o.price * 100);
                const color = getOutcomeColor(idx);
                return (
                  <div
                    key={o.id}
                    className={`border-2 bg-black p-2.5 transition-colors ${
                      scrubRow ? "border-violet" : "border-white/30"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate font-mono text-xs text-steel">
                      <span className="h-2 w-2 shrink-0" style={{ backgroundColor: color }} />
                      <span className="truncate">{o.label}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-lg font-bold tabular-nums text-foreground">{pct}%</span>
                      <span className="font-mono text-[11px] tabular-nums text-steel">
                        {o.price.toFixed(2)} pts
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full bg-white/10">
                      <div className="h-full" style={{ width: `${Math.max(2, pct)}%`, backgroundColor: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Zoomable Chart */}
          <PriceChart
            marketId={market.id}
            b={market.b}
            opensAt={market.opens_at}
            outcomes={liveOutcomes.map((o) => ({ id: o.id, label: o.label, price: o.price, q: o.q }))}
            onScrub={setScrubRow}
          />

          {/* Main Market — the real race this round tracks and resolves off */}
          {parentMarket && parentOutcomesWithPrice && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-steel">
                <span>Main Market</span>
                <Link href={`/m/${parentMarket.slug}`} className="text-acid hover:text-foreground">
                  {parentMarket.question} →
                </Link>
              </div>
              <PriceChart
                marketId={parentMarket.id}
                b={parentMarket.b}
                opensAt={parentMarket.opens_at}
                outcomes={parentOutcomesWithPrice}
              />
            </div>
          )}

          {/* Market Rules & Source Card */}
          <div className="space-y-2 border-2 border-white/30 bg-black p-4 font-mono text-xs text-steel">
            <div className="font-bold uppercase text-foreground">About this market</div>
            {market.description && <p className="leading-relaxed">{market.description}</p>}
            <div className="border-t-2 border-white/10 pt-2">
              <strong className="text-foreground">Resolution Source:</strong> {market.resolution_source}
            </div>
          </div>

          {market.status === "resolved" && (
            <div className="border-2 border-white bg-white/5 p-3.5 font-mono text-xs text-foreground">
              <strong className="text-acid">Resolution:</strong> {market.resolution_note || "Settled by admin."}
            </div>
          )}

          {/* Recent Trades Tape */}
          <div className="border-2 border-white/30 bg-black p-4">
            <div className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-steel">
              Live Trade Activity
            </div>
            <TradeTape marketId={market.id} />
          </div>
        </div>

        {/* Right Sticky Sidebar: Trade Panel */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-16 space-y-4">
            <TradePanel
              marketId={market.id}
              b={market.b}
              status={market.status}
              closesAt={market.closes_at}
              outcomes={liveOutcomes}
              initialUserId={initialUser?.userId}
              initialBalance={initialUser?.balance}
              initialHoldings={initialUser?.holdings}
              onTraded={({ outcomeId, priceAfter }) =>
                setPriceOverride({ outcomeId, price: priceAfter })
              }
            />

            <div className="px-2 font-mono text-[11px] text-steel">
              Trades are executed instantly against an automated market maker using Hanson&apos;s LMSR scoring rule.
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { createClient } from "@/lib/supabase/client";
import { lmsrPrice } from "@/lib/lmsr";
import { formatTimeIST, formatPrice } from "@/lib/format";
import { getOutcomeColor } from "@/lib/colors";
import { LoadingLogo, LogoPulse } from "@/components/Logo";
import SpotlightBorder from "@/components/SpotlightBorder";
import LiveCountdown from "@/components/LiveCountdown";

const supabase = createClient();

type RoundOutcomeRow = { id: string; label: string; ord: number; q: number };
type RoundMarketRow = { id: string; slug: string; b: number; closes_at: string };

async function fetchOpenRound(parentMarketId: string) {
  const { data: market, error: marketErr } = await supabase
    .from("markets")
    .select("id, slug, b, closes_at")
    .eq("parent_market_id", parentMarketId)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (marketErr) throw marketErr;
  if (!market) return null;

  const { data: outcomes, error: outErr } = await supabase
    .from("outcomes")
    .select("id, label, ord, q")
    .eq("market_id", market.id)
    .order("ord", { ascending: true });
  if (outErr) throw outErr;

  return { market: market as RoundMarketRow, outcomes: (outcomes ?? []) as RoundOutcomeRow[] };
}

/**
 * Compact click-through card for the Live tab's main view — same
 * SpotlightCard structure the SU tab uses (badge, odds bar, candidate
 * grid, footer link), not the full chart+TradePanel experience. Clicking
 * it navigates to /m/[round-slug], which already renders the standard
 * full trading interface for any market — round markets are ordinary
 * `markets` rows, so that page needs no special-casing to work here.
 */
export default function LiveRoundCard({
  parentMarketId,
  roleTitle,
}: {
  parentMarketId: string;
  roleTitle: string;
}) {
  const { data: round } = useSWR(
    ["live-round-card", parentMarketId],
    () => fetchOpenRound(parentMarketId),
    { refreshInterval: 3000 }
  );

  const [, forceTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const liveBadge = (
    <span className="flex items-center gap-1.5 border border-crimson bg-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-crimson">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping bg-crimson opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 bg-crimson" />
      </span>
      {roleTitle}
    </span>
  );

  if (round === undefined) {
    return (
      <div className="flex h-56 items-center justify-center border-2 border-white bg-black p-4 shadow-brutal">
        <LoadingLogo />
      </div>
    );
  }

  // eslint-disable-next-line react-hooks/purity -- forceTick above re-triggers this every 1s
  const expired = round ? new Date(round.market.closes_at).getTime() <= Date.now() : false;

  if (!round || expired) {
    return (
      <SpotlightBorder color="var(--crimson)">
        <div className="flex h-56 flex-col gap-4 border-2 border-white bg-black p-4.5 shadow-brutal">
          {liveBadge}
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <LogoPulse size={48} className="text-crimson" />
            <div className="text-center">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
                Resolving…
              </p>
              <p className="mt-1 font-mono text-[11px] text-steel">Next round starts shortly</p>
            </div>
          </div>
        </div>
      </SpotlightBorder>
    );
  }

  const qVec = round.outcomes.map((o) => o.q);
  const outcomesWithPrice = round.outcomes.map((o, i) => ({ ...o, price: lmsrPrice(qVec, round.market.b, i) }));
  const leader = outcomesWithPrice.slice().sort((a, b) => b.price - a.price)[0];

  return (
    <SpotlightBorder color="var(--crimson)">
      <Link
        href={`/m/${round.market.slug}`}
        className="group flex h-full flex-col justify-between border-2 border-white bg-black p-4.5 shadow-brutal transition-transform hover:-translate-x-1 hover:-translate-y-1 hover:shadow-brutal-lg"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            {liveBadge}
            <div className="text-right">
              <LiveCountdown
                closesAt={round.market.closes_at}
                className="block font-mono text-[11px] font-bold uppercase tabular-nums text-steel"
              />
              <span className="block font-mono text-[10px] tabular-nums text-steel/60">
                {formatTimeIST(round.market.closes_at)}
              </span>
            </div>
          </div>

          <h3 className="mt-2 text-base font-bold uppercase tracking-tight text-foreground group-hover:text-acid">
            Who&apos;s leading right now?
          </h3>

          <div className="mt-3.5 flex h-2.5 w-full border border-white/30 bg-black">
            {outcomesWithPrice.map((o, idx) => (
              <div
                key={o.id}
                style={{ width: `${Math.max(1, o.price * 100)}%`, backgroundColor: getOutcomeColor(idx) }}
                title={`${o.label}: ${formatPrice(o.price)}`}
                className="h-full"
              />
            ))}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {outcomesWithPrice.map((o, idx) => {
              const color = getOutcomeColor(idx);
              const isLeader = o.id === leader?.id;
              return (
                <div
                  key={o.id}
                  className={`flex items-center justify-between gap-2 border p-2 text-xs ${
                    isLeader ? "border-white bg-white/5" : "border-white/20 bg-black"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="h-2 w-2 shrink-0" style={{ backgroundColor: color }} />
                    <span className="truncate font-mono font-medium text-foreground">{o.label}</span>
                  </span>
                  <span className="shrink-0 font-mono font-bold tabular-nums text-foreground">
                    {formatPrice(o.price)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-1 border-t-2 border-white/20 pt-3 font-mono text-xs font-bold uppercase text-acid group-hover:text-foreground">
          <span>Trade this round</span>
          <span>→</span>
        </div>
      </Link>
    </SpotlightBorder>
  );
}

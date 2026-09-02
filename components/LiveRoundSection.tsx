"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import useSWR from "swr";
import { createClient } from "@/lib/supabase/client";
import TradePanel from "@/components/TradePanel";
import { LoadingLogo } from "@/components/Logo";
import { lmsrPrice } from "@/lib/lmsr";
import { formatCountdown } from "@/lib/format";
import type { SnapshotMarket, SnapshotOutcome } from "@/lib/types";

// Same reasoning as MarketDetail.tsx: recharts is a sizeable dependency,
// split into its own chunk so pages that never render an open round don't
// pay for it.
const PriceChart = dynamic(() => import("@/components/PriceChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center border-2 border-white bg-black p-4 shadow-brutal">
      <LoadingLogo label="Loading chart…" />
    </div>
  ),
});

const supabase = createClient();

type RoundOutcomeRow = { id: string; label: string; ord: number; q: number };
type RoundMarketRow = { id: string; question: string; b: number; closes_at: string };

// SnapshotMarket (from the public snapshot) deliberately doesn't carry `b`
// — it's an internal LMSR parameter, not something the price feed needs to
// publish. PriceChart needs the real value to replay history correctly, so
// this fetches it directly alongside the round lookup.
async function fetchLiveRoundData(parentMarketId: string) {
  const [{ data: parent, error: parentErr }, { data: market, error: marketErr }] = await Promise.all([
    supabase.from("markets").select("b").eq("id", parentMarketId).single(),
    supabase
      .from("markets")
      .select("id, question, b, closes_at")
      .eq("parent_market_id", parentMarketId)
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (parentErr) throw parentErr;
  if (marketErr) throw marketErr;

  const parentB = Number(parent?.b ?? 0);
  if (!market) return { parentB, round: null };

  const { data: outcomes, error: outErr } = await supabase
    .from("outcomes")
    .select("id, label, ord, q")
    .eq("market_id", market.id)
    .order("ord", { ascending: true });
  if (outErr) throw outErr;

  return {
    parentB,
    round: { market: market as RoundMarketRow, outcomes: (outcomes ?? []) as RoundOutcomeRow[] },
  };
}

/**
 * Full trading experience for the current 5-minute round on a headline
 * race: the parent market's real price chart beside a full TradePanel for
 * the round itself (not the compact buy-only strip this replaced — a round
 * bet deserves the same buy/sell/holdings UI any other market gets).
 * Renders nothing if no round is currently open for this track.
 */
export default function LiveRoundSection({
  parentMarket,
  roleTitle,
}: {
  parentMarket: SnapshotMarket;
  roleTitle: string;
}) {
  const { data } = useSWR(
    ["live-round-section", parentMarket.id],
    () => fetchLiveRoundData(parentMarket.id),
    { refreshInterval: 3000 }
  );

  const [, forceTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const round = data?.round;

  const roundOutcomes: SnapshotOutcome[] = useMemo(() => {
    if (!round) return [];
    const qVec = round.outcomes.map((o) => o.q);
    return round.outcomes.map((o, i) => ({
      id: o.id,
      label: o.label,
      price: lmsrPrice(qVec, round.market.b, i),
      q: o.q,
    }));
  }, [round]);

  // Once a track has genuinely wound down (parent race closed/resolved),
  // there will never be another round — hide entirely rather than show a
  // permanent "resolving" state.
  if (parentMarket.status !== "open") return null;

  const header = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping bg-crimson opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 bg-crimson" />
        </span>
        <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
          Live Round · {roleTitle}
        </h2>
      </div>
      {round && (
        <span className="font-mono text-[11px] font-bold uppercase tabular-nums text-crimson">
          Closes in {formatCountdown(round.market.closes_at)}
        </span>
      )}
    </div>
  );

  // Between rounds — the previous one closed and either hasn't resolved
  // yet or the next hasn't been created yet (cron runs on its own
  // schedule, so this gap is normal, not an error).
  if (!round) {
    return (
      <section className="space-y-3">
        {header}
        <div className="flex h-72 items-center justify-center border-2 border-white bg-black p-4 shadow-brutal">
          <LoadingLogo label="Resolving…" />
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      {header}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <PriceChart marketId={parentMarket.id} b={data.parentB} outcomes={parentMarket.outcomes} />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <TradePanel
            marketId={round.market.id}
            b={round.market.b}
            status="open"
            closesAt={round.market.closes_at}
            outcomes={roundOutcomes}
          />
        </div>
      </div>
    </section>
  );
}

"use client";

import useSWR from "swr";
import { formatPoints, formatShares, formatPrice } from "@/lib/format";
import { LoadingLogo } from "@/components/Logo";

type TapeRow = {
  id: number;
  shares: number;
  cost: number;
  price_after: number;
  created_at: string;
  profiles: { display_name: string } | null;
  outcomes: { label: string } | null;
};

// Routed through a cached server endpoint (not a direct browser->Supabase
// query) so concurrent viewers of the same market share one upstream query
// per cache window instead of one per open tab.
async function fetchTape(marketId: string): Promise<TapeRow[]> {
  const res = await fetch(`/api/markets/${marketId}/tape`);
  if (!res.ok) throw new Error(`trade tape fetch failed: ${res.status}`);
  const { trades } = (await res.json()) as { trades: TapeRow[] };
  return trades;
}

export default function TradeTape({ marketId }: { marketId: string }) {
  const { data, isLoading } = useSWR(["trade-tape", marketId], () => fetchTape(marketId), {
    refreshInterval: 5000,
  });

  if (isLoading && !data) {
    return (
      <div className="flex h-28 items-center justify-center border-2 border-white/20 bg-white/5">
        <LoadingLogo />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return <p className="font-mono text-xs text-steel">No trades recorded on this market yet.</p>;
  }

  return (
    <ul className="divide-y divide-white/10 font-mono text-xs">
      {data.map((t) => {
        const isBuy = t.shares > 0;
        let displayName = (t.profiles?.display_name ?? "").trim();
        if (displayName.startsWith("@")) displayName = displayName.slice(1);
        if (displayName.includes("@")) displayName = displayName.split("@")[0].trim();
        const handle = displayName || "trader";
        return (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <span className={`font-bold ${isBuy ? "text-acid" : "text-crimson"}`}>
                {isBuy ? "BUY" : "SELL"}
              </span>{" "}
              <span className="text-steel">{formatShares(Math.abs(t.shares))} sh</span>{" "}
              <span className="font-medium text-foreground">{t.outcomes?.label ?? "—"}</span>{" "}
              <span className="text-steel">@{handle}</span>
            </div>
            <div className="shrink-0 text-right tabular-nums text-steel">
              <span className="font-bold text-foreground">{formatPoints(Math.abs(t.cost))} pts</span>{" "}
              <span className="text-steel">({formatPrice(t.price_after)})</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

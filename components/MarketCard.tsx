import Link from "next/link";
import type { SnapshotMarket } from "@/lib/types";
import { formatPoints, formatPrice, timeUntil } from "@/lib/format";
import { getOutcomeColor } from "@/lib/colors";
import { getCategoryLabel } from "@/lib/categories";
import SpotlightBorder from "@/components/SpotlightBorder";

export default function MarketCard({ market }: { market: SnapshotMarket }) {
  const leader = market.outcomes.slice().sort((a, b) => b.price - a.price)[0];
  const categoryLabel = getCategoryLabel(market);
  const leaderColor = getOutcomeColor(market.outcomes.findIndex((o) => o.id === leader?.id));

  return (
    <SpotlightBorder color={leaderColor}>
      <Link
        href={`/m/${market.slug}`}
        className="group flex h-full flex-col justify-between border-2 border-white bg-black p-4 shadow-brutal transition-transform hover:-translate-x-1 hover:-translate-y-1 hover:shadow-brutal-lg"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            {categoryLabel ? (
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan">
                {categoryLabel}
              </span>
            ) : (
              <span />
            )}
            {market.status === "open" ? (
              <span className="font-mono text-[11px] font-bold uppercase text-steel">
                {timeUntil(market.closes_at)}
              </span>
            ) : (
              <span className="border border-steel px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-steel">
                {market.status}
              </span>
            )}
          </div>

          <h3 className="mt-2 text-sm font-bold uppercase leading-snug tracking-tight text-foreground group-hover:text-acid">
            {market.question}
          </h3>

          <div className="mt-4 space-y-2.5">
            {market.outcomes.map((o, idx) => {
              const color = getOutcomeColor(idx);
              return (
                <div key={o.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 truncate pr-2">
                      <span className="h-2 w-2 shrink-0" style={{ backgroundColor: color }} />
                      <span className="truncate font-mono text-steel">{o.label}</span>
                    </div>
                    <span className="shrink-0 font-mono font-bold tabular-nums text-foreground">
                      {formatPrice(o.price)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full border border-white/30 bg-black">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.max(2, o.price * 100)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t-2 border-white/20 pt-2.5 font-mono text-[11px] text-steel">
          <span>
            LEADING: <strong className="font-bold text-foreground">{leader?.label}</strong>
          </span>
          <span className="tabular-nums">{formatPoints(market.volume_24h)} PTS VOL</span>
        </div>
      </Link>
    </SpotlightBorder>
  );
}

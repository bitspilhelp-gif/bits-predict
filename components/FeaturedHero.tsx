"use client";

import Link from "next/link";
import useSWR from "swr";
import type { SnapshotMarket } from "@/lib/types";
import { formatPoints, formatPrice, timeUntil } from "@/lib/format";
import { getOutcomeColor } from "@/lib/colors";
import { createClient } from "@/lib/supabase/client";
import SpotlightBorder from "@/components/SpotlightBorder";
import LiveRoundSection from "@/components/LiveRoundSection";

const SPARKLINE_WINDOW_MS = 24 * 60 * 60 * 1000;

// Keyed by outcome_id, values are `price_after` in chronological order —
// exactly what's already stored per trade row (0001_schema.sql), so this
// needs no LMSR replay the way PriceChart's full history chart does.
type SparklineMap = Map<string, number[]>;

async function fetchSparklines(marketIds: string[]): Promise<SparklineMap> {
  const supabase = createClient();
  const since = new Date(Date.now() - SPARKLINE_WINDOW_MS).toISOString();
  const { data, error } = await supabase
    .from("trades")
    .select("outcome_id, price_after, created_at")
    .in("market_id", marketIds)
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(2000);
  if (error) throw error;

  const byOutcome: SparklineMap = new Map();
  for (const row of data ?? []) {
    const list = byOutcome.get(row.outcome_id) ?? [];
    list.push(Number(row.price_after));
    byOutcome.set(row.outcome_id, list);
  }
  return byOutcome;
}

export default function FeaturedHero({ markets }: { markets: SnapshotMarket[] }) {
  const prezMarket = markets.find((m) => m.slug === "su-president-2026");
  const gensecMarket = markets.find((m) => m.slug === "su-gensec-2026");

  const marketIds = [prezMarket?.id, gensecMarket?.id].filter((id): id is string => Boolean(id));

  // One query covers both spotlight cards — 24h momentum is a background
  // indicator, not the live price, so this polls far slower than the
  // snapshot (which already keeps the percentages themselves current).
  const { data: sparklines } = useSWR(
    marketIds.length ? ["sparklines", ...marketIds] : null,
    () => fetchSparklines(marketIds),
    { refreshInterval: 30000 }
  );

  if (!prezMarket && !gensecMarket) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping bg-acid opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 bg-acid" />
          </span>
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
            SU Executive Spotlight
          </h2>
        </div>
        <span className="font-mono text-[11px] font-bold uppercase text-cyan">Live Campus Odds</span>
      </div>

      <div className="grid gap-3.5 md:grid-cols-2">
        {prezMarket && (
          <SpotlightCard market={prezMarket} roleTitle="SU President" sparklines={sparklines} />
        )}
        {gensecMarket && (
          <SpotlightCard market={gensecMarket} roleTitle="SU General Secretary" sparklines={sparklines} />
        )}
      </div>

      {prezMarket && <LiveRoundSection parentMarket={prezMarket} roleTitle="SU President" />}
      {gensecMarket && <LiveRoundSection parentMarket={gensecMarket} roleTitle="SU General Secretary" />}
    </section>
  );
}

function SpotlightCard({
  market,
  roleTitle,
  sparklines,
}: {
  market: SnapshotMarket;
  roleTitle: string;
  sparklines?: SparklineMap;
}) {
  const sortedOutcomes = market.outcomes.slice().sort((a, b) => b.price - a.price);
  const leader = sortedOutcomes[0];
  const totalVol = market.volume_24h ?? 0;

  return (
    <SpotlightBorder color="var(--violet)">
      <div className="flex h-full flex-col justify-between border-2 border-white bg-black p-4.5 shadow-brutal">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="border border-violet bg-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-violet">
              {roleTitle}
            </span>
            <span className="font-mono text-[11px] font-bold uppercase text-steel">
              {timeUntil(market.closes_at)}
            </span>
          </div>

          <Link href={`/m/${market.slug}`} className="group block">
            <h3 className="mt-2 text-base font-bold uppercase tracking-tight text-foreground group-hover:text-acid">
              {market.question}
            </h3>
          </Link>

          {/* Stacked 100% Probability Multi-Bar */}
          <div className="mt-3.5 flex h-2.5 w-full border border-white/30 bg-black">
            {market.outcomes.map((o, idx) => {
              const pct = Math.max(1, o.price * 100);
              const color = getOutcomeColor(idx);
              return (
                <div
                  key={o.id}
                  style={{ width: `${pct}%`, backgroundColor: color }}
                  title={`${o.label}: ${formatPrice(o.price)}`}
                  className="h-full"
                />
              );
            })}
          </div>

          {/* Candidate Odds Grid — each tile carries a 24h momentum sparkline */}
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {market.outcomes.map((o, idx) => {
              const color = getOutcomeColor(idx);
              const isLeader = o.id === leader?.id;
              const history = sparklines?.get(o.id) ?? [];
              const points = [...history, o.price];
              return (
                <Link
                  key={o.id}
                  href={`/m/${market.slug}`}
                  className={`flex flex-col gap-1 border p-2 text-xs transition-colors ${
                    isLeader
                      ? "border-white bg-white/5"
                      : "border-white/20 bg-black hover:border-white/50"
                  }`}
                >
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="h-2 w-2 shrink-0" style={{ backgroundColor: color }} />
                      <span className="truncate font-mono font-medium text-foreground">{o.label}</span>
                    </div>
                    <span className="shrink-0 font-mono font-bold tabular-nums text-foreground">
                      {formatPrice(o.price)}
                    </span>
                  </div>
                  <Sparkline points={points} color={color} />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t-2 border-white/20 pt-3 font-mono text-xs">
          <span className="tabular-nums text-steel">{formatPoints(totalVol)} PTS 24H VOL</span>
          <Link
            href={`/m/${market.slug}`}
            className="inline-flex items-center gap-1 font-bold uppercase text-acid hover:text-foreground"
          >
            <span>Trade {roleTitle}</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </SpotlightBorder>
  );
}

// High-contrast 24h momentum sparkline — a probability that spiked from
// 20% to 65% should be visible at a glance, not just readable as a number.
// Hand-rolled SVG rather than pulling recharts into the homepage bundle
// (only the market-detail page needs a full charting library).
function Sparkline({ points, color }: { points: number[]; color: string }) {
  const width = 100;
  const height = 22;

  if (points.length < 2) {
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full">
        <line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke={color} strokeWidth={1.5} strokeOpacity={0.4} />
      </svg>
    );
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 0.01;
  const pad = 3;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = pad + (1 - (p - min) / range) * (height - pad * 2);
    return [x, y] as const;
  });

  const linePoints = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const areaPath = `M0,${height} L${coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} L${width},${height} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
      <path d={areaPath} fill={color} fillOpacity={0.15} stroke="none" />
      <polyline points={linePoints} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

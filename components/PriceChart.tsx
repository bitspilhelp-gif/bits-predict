"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import type { TooltipContentProps, TooltipPayloadEntry } from "recharts";
import { lmsrPrice } from "@/lib/lmsr";
import { formatPrice } from "@/lib/format";
import { CANDIDATE_COLORS } from "@/lib/colors";
import { LoadingLogo } from "@/components/Logo";

type RawTrade = { id: number; outcome_id: string; shares: number; created_at: string };

// Routed through a cached server endpoint (not a direct browser->Supabase
// query) so concurrent viewers of the same market share one upstream query
// per cache window instead of one per open tab. Pagination/the 5000-row
// safety cap now live server-side in app/api/markets/[marketId]/trades.
async function fetchTrades(marketId: string): Promise<RawTrade[]> {
  const res = await fetch(`/api/markets/${marketId}/trades`);
  if (!res.ok) throw new Error(`trades fetch failed: ${res.status}`);
  const { trades } = (await res.json()) as { trades: RawTrade[] };
  return trades;
}

// SWR's default `compare` is a deep-equal over the whole array — it already
// skips a re-render when data is unchanged, but still walks up to 5000
// objects to find that out, every 5s tick, whether anything changed or not.
// Trades are an append-only, chronologically ascending log with a bigserial
// `id`, so the newest row's id uniquely fingerprints "did anything change"
// in O(1): same length AND same last id means the exact same window came
// back. This is what actually stops allRows' LMSR replay below from
// re-running on every poll tick when nothing changed.
function tradesEqual(a?: RawTrade[], b?: RawTrade[]): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  if (a.length === 0) return true;
  return a[a.length - 1].id === b[a.length - 1].id;
}

type OutcomeMeta = {
  id: string;
  label: string;
  price?: number;
  /** Current LMSR q — see the anchored-reconstruction comment in allRows below. */
  q?: number;
};

export type ChartRow = {
  t: number;
} & Record<string, number>;

type Props = {
  marketId: string;
  outcomes: OutcomeMeta[];
  b?: number;
  opensAt?: string;
  /** Fires with the hovered row (or null on mouse-leave) for odds-scrubbing. */
  onScrub?: (row: ChartRow | null) => void;
};

const PALETTE = CANDIDATE_COLORS;

type TimeRange = "15M" | "1H" | "6H" | "24H" | "ALL";
type YAxisMode = "fixed" | "auto";

// MarketDetail passes a freshly-mapped `outcomes` array on every render
// (every ~2.5s, driven by its own snapshot poll), even when the underlying
// prices/q haven't changed. allRows' LMSR replay below needs to key off
// outcomes' *content*, not its object identity, or it re-runs the full
// replay on every one of those ticks regardless of `tradesEqual` above.
// This computes a cheap signature (only 2-6 outcomes) to use as the memo
// dependency instead of the array reference — the memo body still reads
// the current `outcomes` closure value directly, which is safe: on any
// render where the signature actually changes, `outcomes` is guaranteed to
// be that render's fresh value too.
function outcomesSignature(outcomes: OutcomeMeta[]): string {
  return outcomes.map((o) => `${o.id}:${o.price}:${o.q}:${o.label}`).join("|");
}

export default function PriceChart({ marketId, outcomes, b = 30000, opensAt, onScrub }: Props) {
  // SWR caches/dedupes across mounts (revisiting the market page no longer
  // re-fetches and re-replays trade history from scratch) and polls so new
  // trades show up on the chart without a full remount.
  const { data: tradeData, isLoading: tradeDataLoading } = useSWR(
    ["trades", marketId],
    () => fetchTrades(marketId),
    { refreshInterval: 5000, compare: tradesEqual }
  );
  const [timeRange, setTimeRange] = useState<TimeRange>("ALL");
  const [yAxisMode, setYAxisMode] = useState<YAxisMode>("fixed");
  const [hiddenOutcomes, setHiddenOutcomes] = useState<Set<string>>(new Set());
  const [hoveredOutcomeId, setHoveredOutcomeId] = useState<string | null>(null);

  const outcomesKey = outcomesSignature(outcomes);

  // Map outcome ID to index in outcomes array. Keyed on outcomesKey (a
  // content fingerprint), not `outcomes` itself — see outcomesSignature's
  // comment above.
  const outcomeIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    outcomes.forEach((o, i) => map.set(o.id, i));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on outcomesKey, see outcomesSignature's comment
  }, [outcomesKey]);

  // Reconstruct the historical price curve using LMSR math.
  const allRows: ChartRow[] = useMemo(() => {
    const N = outcomes.length;
    if (N === 0) return [];

    // Wall-clock time is genuinely part of this chart's output (it's what
    // draws the line to "now"); the memo's other deps (tradeData,
    // outcomesKey, b, opensAt) already change often enough — via SWR's
    // 5s poll — that this doesn't go stale for long.
    // eslint-disable-next-line react-hooks/purity -- see comment above
    const openTimestamp = opensAt ? new Date(opensAt).getTime() : Date.now() - 24 * 60 * 60 * 1000;
    // eslint-disable-next-line react-hooks/purity -- see comment above
    const now = Date.now();

    const initialRow = (): ChartRow => {
      const qZero = new Array(N).fill(0);
      const row: ChartRow = { t: Math.min(openTimestamp, now - 60000) };
      outcomes.forEach((o, i) => (row[o.id] = lmsrPrice(qZero, b, i)));
      return row;
    };

    const trades = tradeData ?? [];

    // Anchored reconstruction: start from the market's TRUE current q (the
    // outcomes prop's `q`, same value TradePanel/hero cards already show)
    // and walk trades BACKWARD, undoing each one, instead of replaying
    // forward from q=0. This guarantees the rightmost point always matches
    // reality exactly. Forward-replay-from-genesis looks equivalent in the
    // common case, but silently diverges from truth for any market whose
    // outcomes.q was ever adjusted outside of a trade (e.g. an admin
    // liquidity rescale, see 0011_scale_liquidity_10x.sql) — the replay
    // has no way to see that adjustment, since no trade row represents it.
    const haveCurrentQ = outcomes.every((o) => typeof o.q === "number");
    if (haveCurrentQ) {
      const qNow = outcomes.map((o) => o.q as number);
      const q = qNow.slice();
      const descRows: ChartRow[] = [];

      for (let k = trades.length - 1; k >= 0; k--) {
        const t = trades[k];
        const row: ChartRow = { t: new Date(t.created_at).getTime() };
        outcomes.forEach((o, i) => (row[o.id] = lmsrPrice(q, b, i)));
        descRows.push(row);

        const idx = outcomeIndexMap.get(t.outcome_id);
        if (idx !== undefined && idx >= 0) q[idx] -= Number(t.shares);
      }

      const latestRow: ChartRow = { t: now };
      outcomes.forEach((o, i) => (latestRow[o.id] = lmsrPrice(qNow, b, i)));

      return [initialRow(), ...descRows.reverse(), latestRow];
    }

    // Fallback for any caller not yet passing q: forward replay from
    // genesis, as before.
    const q = new Array(N).fill(0);
    const rows: ChartRow[] = [initialRow()];
    for (const t of trades) {
      const idx = outcomeIndexMap.get(t.outcome_id);
      if (idx !== undefined && idx >= 0) q[idx] += Number(t.shares);
      const row: ChartRow = { t: new Date(t.created_at).getTime() };
      outcomes.forEach((o, i) => (row[o.id] = lmsrPrice(q, b, i)));
      rows.push(row);
    }
    const latestRow: ChartRow = { t: now };
    outcomes.forEach((o, i) => (latestRow[o.id] = lmsrPrice(q, b, i)));
    rows.push(latestRow);
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on outcomesKey (content fingerprint), not outcomes' object identity, see outcomesSignature's comment
  }, [outcomesKey, b, opensAt, tradeData, outcomeIndexMap]);

  // Filter rows by selected Time Range
  const filteredRows = useMemo(() => {
    if (timeRange === "ALL" || allRows.length <= 1) return allRows;

    // Same tradeoff as the allRows memo above: this genuinely needs the
    // current time to compute the visible window.
    // eslint-disable-next-line react-hooks/purity -- see comment above
    const now = Date.now();
    const durationMs =
      timeRange === "15M"
        ? 15 * 60 * 1000
        : timeRange === "1H"
        ? 1 * 60 * 60 * 1000
        : timeRange === "6H"
        ? 6 * 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;

    const cutoff = now - durationMs;
    const matching = allRows.filter((r) => r.t >= cutoff);

    if (matching.length === 0 && allRows.length > 0) {
      const last = allRows[allRows.length - 1];
      return [{ ...last, t: cutoff }, last];
    }

    if (matching.length > 0 && matching[0].t > cutoff) {
      const prev = allRows.filter((r) => r.t < cutoff).pop() || matching[0];
      return [{ ...prev, t: cutoff }, ...matching];
    }

    return matching;
  }, [allRows, timeRange]);

  const currentXDomain = useMemo<[number | "dataMin", number | "dataMax"]>(() => {
    if (filteredRows.length === 0) return ["dataMin", "dataMax"];
    return [filteredRows[0].t, filteredRows[filteredRows.length - 1].t];
  }, [filteredRows]);

  // Auto-fit zooms the Y-axis to whatever price range the *visible* (not
  // hidden) series actually cover in the current time window — much more
  // readable than a fixed 0-100% scale once a candidate settles into a
  // narrow band. Padded by 10% of the range (min 2 points) so lines don't
  // touch the plot edges.
  const yDomain = useMemo<[number, number]>(() => {
    if (yAxisMode === "fixed") return [0, 1];
    let min = Infinity;
    let max = -Infinity;
    for (const row of filteredRows) {
      for (const o of outcomes) {
        if (hiddenOutcomes.has(o.id)) continue;
        const v = row[o.id];
        if (typeof v === "number") {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
    const pad = Math.max(0.02, (max - min) * 0.1);
    return [Math.max(0, min - pad), Math.min(1, max + pad)];
  }, [yAxisMode, filteredRows, outcomes, hiddenOutcomes]);

  const handleMouseMove = (e: { activeTooltipIndex?: number | string | null } | null) => {
    // Odds-scrubbing: report the hovered row up so MarketDetail's summary
    // tiles can track it. `activeTooltipIndex` is the row's index into the
    // `data` array we handed the chart (filteredRows) — no lookup needed.
    // Recharts exposes this as a plain number for numeric-indexed charts
    // like this one, but its type is technically `number | string | null`
    // (shared with categorical charts) — parse defensively either way.
    if (!onScrub) return;
    const idx = e?.activeTooltipIndex;
    const numIdx = typeof idx === "number" ? idx : typeof idx === "string" ? Number(idx) : NaN;
    const row = Number.isInteger(numIdx) ? filteredRows[numIdx] : undefined;
    onScrub(row ?? null);
  };

  const handleMouseLeave = () => {
    onScrub?.(null);
  };

  const toggleOutcome = (id: string) => {
    setHiddenOutcomes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (next.size < outcomes.length - 1) {
          next.add(id);
        }
      }
      return next;
    });
  };

  const showOnlyTop3 = () => {
    const sorted = outcomes.slice().sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    const top3Ids = new Set(sorted.slice(0, 3).map((o) => o.id));
    const toHide = new Set<string>();
    outcomes.forEach((o) => {
      if (!top3Ids.has(o.id)) toHide.add(o.id);
    });
    setHiddenOutcomes(toHide);
  };

  const showAll = () => {
    setHiddenOutcomes(new Set());
  };

  if (tradeDataLoading && !tradeData) {
    return (
      <div className="flex h-72 items-center justify-center border-2 border-white bg-black p-4 shadow-brutal">
        <LoadingLogo label="Loading chart…" />
      </div>
    );
  }

  const tradeCount = tradeData?.length ?? 0;

  return (
    <div className="relative select-none border-2 border-white bg-black p-4 shadow-brutal">
      {/* Header: label + trade count on the left, time range on the right */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/20 pb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-steel">
            Probability Chart
          </span>
          <span className="font-mono text-[11px] text-steel">
            {tradeCount > 0 ? `${tradeCount} ${tradeCount === 1 ? "trade" : "trades"}` : "Initial Parity"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-white/30 bg-black p-0.5 font-mono text-xs">
            <button
              onClick={() => setYAxisMode((m) => (m === "fixed" ? "auto" : "fixed"))}
              title={yAxisMode === "auto" ? "Zoomed to the visible price range — click for fixed 0-100%" : "Fixed 0-100% — click to auto-fit the visible price range"}
              className={`px-2.5 py-0.5 font-bold transition-colors ${
                yAxisMode === "auto" ? "bg-violet text-black" : "text-steel hover:text-foreground"
              }`}
            >
              {yAxisMode === "auto" ? "AUTO" : "0–100%"}
            </button>
          </div>

          <div className="flex items-center border border-white/30 bg-black p-0.5 font-mono text-xs">
            {(["15M", "1H", "6H", "24H", "ALL"] as TimeRange[]).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2.5 py-0.5 font-bold transition-colors ${
                  timeRange === r ? "bg-cyan text-black" : "text-steel hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend — click an outcome to hide/show its line */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {outcomes.map((o, i) => {
          const isHidden = hiddenOutcomes.has(o.id);
          const isHovered = hoveredOutcomeId === o.id;
          const color = PALETTE[i % PALETTE.length];

          return (
            <button
              key={o.id}
              onClick={() => toggleOutcome(o.id)}
              onMouseEnter={() => setHoveredOutcomeId(o.id)}
              onMouseLeave={() => setHoveredOutcomeId(null)}
              title={isHidden ? `Click to show ${o.label}` : `Click to hide ${o.label}`}
              className={`flex items-center gap-1.5 border px-2 py-1 font-mono text-xs transition-all ${
                isHidden
                  ? "border-white/20 bg-black text-steel opacity-40 line-through"
                  : isHovered
                  ? "border-white bg-white/10 font-bold text-foreground"
                  : "border-white/30 bg-black text-steel hover:border-white/60"
              }`}
            >
              <span className="h-2 w-2 shrink-0" style={{ backgroundColor: color }} />
              <span className="max-w-[140px] truncate">{o.label}</span>
              {typeof o.price === "number" && (
                <span className="font-mono tabular-nums text-foreground">{formatPrice(o.price)}</span>
              )}
            </button>
          );
        })}

        {outcomes.length > 3 && (
          <div className="ml-auto flex items-center gap-1 font-mono text-[11px] text-steel">
            <button onClick={showOnlyTop3} className="hover:text-acid">
              Top 3
            </button>
            <span>·</span>
            <button onClick={showAll} className="hover:text-acid">
              All
            </button>
          </div>
        )}
      </div>

      {/* Chart Canvas */}
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={filteredRows}
            margin={{ top: 10, right: 12, bottom: 4, left: 0 }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" vertical={false} />
            <XAxis
              dataKey="t"
              type="number"
              domain={currentXDomain}
              allowDataOverflow
              tickFormatter={(t) => {
                const date = new Date(t);
                return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              }}
              tick={{ fontSize: 10, fill: "#8a8a8a" }}
              axisLine={{ stroke: "#ffffff30" }}
              tickLine={false}
            />
            <YAxis
              domain={yDomain}
              allowDataOverflow
              tickFormatter={(v) => `${Math.round(v * 100)}%`}
              tick={{ fontSize: 10, fill: "#8a8a8a" }}
              axisLine={{ stroke: "#ffffff30" }}
              tickLine={false}
              width={42}
            />
            <Tooltip
              content={
                <CustomTooltip
                  outcomes={outcomes}
                  palette={PALETTE}
                  hiddenOutcomes={hiddenOutcomes}
                  hoveredId={hoveredOutcomeId}
                />
              }
            />

            {outcomes.map((o, i) => {
              if (hiddenOutcomes.has(o.id)) return null;
              const color = PALETTE[i % PALETTE.length];
              const isHovered = hoveredOutcomeId === o.id;
              const isOtherHovered = hoveredOutcomeId !== null && !isHovered;

              return (
                <Line
                  key={o.id}
                  type="linear"
                  dataKey={o.id}
                  name={o.label}
                  stroke={color}
                  strokeWidth={isHovered ? 3.5 : 2}
                  strokeOpacity={isOtherHovered ? 0.2 : 1}
                  dot={false}
                  activeDot={{ r: 5, fill: color, stroke: "#000", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// `Partial<TooltipContentProps>` because recharts injects active/payload/label
// itself by cloning the `<CustomTooltip .../>` element passed to `content=`
// below — the JSX call site never sets them directly.
type CustomTooltipProps = Partial<TooltipContentProps<number, string>> & {
  outcomes: OutcomeMeta[];
  palette: string[];
  hiddenOutcomes: Set<string>;
  hoveredId: string | null;
};

// Custom Tooltip
function CustomTooltip({
  active,
  payload,
  label,
  outcomes,
  palette,
  hiddenOutcomes,
  hoveredId,
}: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;

  // Recharts always supplies `label` when `active` + `payload` are set for
  // this chart (the "t" dataKey on every row) — the prop is typed optional
  // only because Tooltip is generic over chart types that don't guarantee it.
  const date = new Date(label as string | number);
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const dateStr = date.toLocaleDateString([], { month: "short", day: "numeric" });

  const sorted = payload
    .slice()
    .filter((p: TooltipPayloadEntry) => !hiddenOutcomes.has(p.dataKey as string))
    .sort((a: TooltipPayloadEntry, b: TooltipPayloadEntry) => Number(b.value) - Number(a.value));

  return (
    <div className="border-2 border-white bg-black p-3 font-mono text-xs text-foreground shadow-brutal">
      <div className="mb-2 flex items-center justify-between gap-4 border-b border-white/20 pb-1.5 text-[11px] text-steel">
        <span>{dateStr}</span>
        <span className="font-bold text-foreground">{timeStr}</span>
      </div>

      <div className="space-y-1.5">
        {sorted.map((item) => {
          // `dataKey` is always an outcome id (a string) in this chart — set
          // explicitly via `dataKey={o.id}` on each <Line> below.
          const dataKey = item.dataKey as string;
          const outcome = outcomes.find((o) => o.id === dataKey);
          const outcomeIdx = outcomes.findIndex((o) => o.id === dataKey);
          const color = palette[outcomeIdx % palette.length];
          const val = Number(item.value);
          const isHighlighted = hoveredId === dataKey;

          return (
            <div
              key={dataKey}
              className={`flex items-center justify-between gap-4 ${
                isHighlighted ? "font-bold text-foreground" : "text-steel"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2" style={{ backgroundColor: color }} />
                <span className="max-w-[140px] truncate">{outcome?.label ?? dataKey}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold tabular-nums text-foreground">{(val * 100).toFixed(1)}%</span>
                <span className="text-[10px] tabular-nums text-steel">({val.toFixed(2)})</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

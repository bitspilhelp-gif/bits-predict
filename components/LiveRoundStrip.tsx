"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { createClient } from "@/lib/supabase/client";
import { lmsrPrice, sharesForPoints } from "@/lib/lmsr";
import { formatPoints, formatPrice } from "@/lib/format";
import { getOutcomeColor } from "@/lib/colors";
import { BALANCE_SWR_KEY } from "@/components/Nav";

type RoundOutcome = { id: string; label: string; ord: number; q: number };
type RoundMarket = { id: string; question: string; b: number; closes_at: string };

const supabase = createClient();

function round6(n: number) {
  return Math.round(n * 1e6) / 1e6;
}

function countdown(closesAt: string): string {
  const ms = Math.max(0, new Date(closesAt).getTime() - Date.now());
  const sec = Math.ceil(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

async function fetchOpenRound(parentMarketId: string) {
  const { data: market, error: marketErr } = await supabase
    .from("markets")
    .select("id, question, b, closes_at")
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

  return { market: market as RoundMarket, outcomes: (outcomes ?? []) as RoundOutcome[] };
}

/**
 * Compact, buy-only trade strip for a 5-minute round market — deliberately
 * not TradePanel (no sell mode, no holdings, no quote-refine round trip):
 * a round is a quick impulsive bet, not a position you manage. Embedded
 * inline in FeaturedHero's SpotlightCard, one per headline race, keyed off
 * that race's `parent_market_id` link (see 0013_leader_rounds.sql).
 */
export default function LiveRoundStrip({ parentMarketId }: { parentMarketId: string }) {
  const { data: round, mutate: mutateRound } = useSWR(
    ["live-round", parentMarketId],
    () => fetchOpenRound(parentMarketId),
    { refreshInterval: 3000 }
  );

  const { data: userId } = useSWR("auth-user", async () => {
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  });

  const outcomes = useMemo(() => round?.outcomes ?? [], [round]);
  const [outcomeId, setOutcomeId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, forceTick] = useState(0);

  // Re-render every second so the countdown stays live without re-fetching.
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const selectedId = outcomeId && outcomes.some((o) => o.id === outcomeId) ? outcomeId : outcomes[0]?.id ?? null;

  const qVec = useMemo(() => outcomes.map((o) => o.q), [outcomes]);
  const idx = outcomes.findIndex((o) => o.id === selectedId);

  const preview = useMemo(() => {
    const n = Number(amount);
    if (!round || !amount || Number.isNaN(n) || n <= 0 || idx < 0) return null;
    return sharesForPoints(qVec, round.market.b, idx, n);
  }, [round, amount, idx, qVec]);

  if (!round) return null;

  const addAmount = (delta: number) => setAmount(String((Number(amount) || 0) + delta));

  async function submit() {
    if (!preview || idx < 0 || !selectedId || !round) return;
    setBusy(true);
    setError(null);

    const shares = round6(preview.shares);
    const { data, error: rpcErr } = await supabase.rpc("execute_trade", {
      p_outcome_id: selectedId,
      p_shares: shares,
      p_max_cost: preview.cost * 1.02,
    });

    setBusy(false);
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    const result = data as { balance: number };
    if (userId) {
      globalMutate(BALANCE_SWR_KEY(userId), result.balance, { revalidate: false });
    }
    setAmount("");
    mutateRound();
  }

  return (
    <div className="mt-3.5 border-t-2 border-white/20 pt-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping bg-crimson opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 bg-crimson" />
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-crimson">Live Round</span>
        </div>
        <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">
          closes in {countdown(round.market.closes_at)}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {outcomes.map((o, i) => {
          const color = getOutcomeColor(i);
          const isSelected = o.id === selectedId;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setOutcomeId(o.id)}
              className={`flex items-center gap-1 border px-1.5 py-1 font-mono text-[11px] transition-colors ${
                isSelected ? "border-white bg-white/10 font-bold text-foreground" : "border-white/20 text-steel hover:border-white/50"
              }`}
            >
              <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: color }} />
              <span className="max-w-[70px] truncate">{o.label}</span>
              <span className="tabular-nums">{formatPrice(lmsrPrice(qVec, round.market.b, i))}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        <input
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError(null);
          }}
          placeholder="pts"
          className="w-16 border-2 border-white/30 bg-black px-2 py-1 font-mono text-xs text-foreground placeholder-steel focus:border-acid focus:outline-none"
        />
        {[50, 100, 250].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => addAmount(v)}
            className="px-1 font-mono text-[10px] text-steel hover:text-acid"
          >
            +{v}
          </button>
        ))}
        <button
          type="button"
          onClick={submit}
          disabled={busy || !preview || preview.shares === 0 || userId === null || userId === undefined}
          className="ml-auto border-2 border-acid bg-acid px-3 py-1 font-mono text-[11px] font-bold uppercase text-black transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40"
        >
          {busy ? "…" : "Buy"}
        </button>
      </div>

      {preview && preview.shares > 0 && (
        <p className="mt-1 font-mono text-[10px] text-steel">
          ~{formatPoints(preview.shares)} shares for {formatPoints(preview.cost)} pts
        </p>
      )}
      {error && <p className="mt-1 font-mono text-[10px] font-bold text-crimson">{error}</p>}
    </div>
  );
}

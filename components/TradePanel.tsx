"use client";

import { useMemo, useState } from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { createClient } from "@/lib/supabase/client";
import { LoadingLogo } from "@/components/Logo";
import { sharesForPoints, previewBuy, previewSell, lmsrPrice, type TradePreview } from "@/lib/lmsr";
import { formatPoints, formatPrice, formatShares } from "@/lib/format";
import { signInWithGoogle } from "@/app/auth/actions";
import { SignInButton } from "@/components/SignInButton";
import { BALANCE_SWR_KEY } from "@/components/Nav";
import { PRIMARY_URL } from "@/lib/useSnapshot";
import type { SnapshotOutcome, MarketStatus } from "@/lib/types";

type Props = {
  marketId: string;
  b: number;
  status: MarketStatus;
  closesAt: string;
  outcomes: SnapshotOutcome[];
  // `prices` covers every outcome in the market, not just the traded one —
  // LMSR is zero-sum coupled, so buying one candidate pushes every other
  // candidate's price down in the same instant. The traded outcome's entry
  // is the exact server-computed price_after; the rest are recomputed
  // client-side from the same updated q vector (lib/lmsr.ts mirrors the
  // backend formula exactly), so the whole odds panel updates instantly
  // instead of only the one outcome that was traded.
  onTraded?: (patch: { prices: Record<string, number>; balance: number }) => void;
  // Seeded from the market page's server-side session read (same pattern
  // as app/layout.tsx's profile fetch), so signed-in traders see their
  // balance/holdings on first paint instead of a loading skeleton.
  initialUserId?: string | null;
  initialBalance?: number | null;
  initialHoldings?: Record<string, number>;
};

function round6(n: number) {
  return Math.round(n * 1e6) / 1e6;
}

type BalanceAndHoldings = { balance: number | null; holdings: Record<string, number> };

const supabase = createClient();

export default function TradePanel({
  marketId,
  b,
  status,
  outcomes,
  onTraded,
  initialUserId,
  initialBalance,
  initialHoldings,
}: Props) {
  // Shared "auth-user" key means this is fetched (and cached) once no
  // matter how many components on the page need it, same dedupe pattern
  // as lib/useSnapshot.ts.
  const { data: userId } = useSWR(
    "auth-user",
    async () => {
      const { data } = await supabase.auth.getUser();
      return data.user?.id ?? null;
    },
    { fallbackData: initialUserId }
  );

  const { data: balanceAndHoldings, mutate: mutateBalanceAndHoldings } =
    useSWR<BalanceAndHoldings>(
      userId ? ["balance-holdings", userId, marketId] : null,
      async (): Promise<BalanceAndHoldings> => {
        const [{ data: profile }, { data: positions }] = await Promise.all([
          supabase.from("profiles").select("balance").eq("id", userId as string).single(),
          supabase
            .from("positions")
            .select("outcome_id, shares")
            .eq("user_id", userId as string)
            .eq("market_id", marketId),
        ]);
        const holdings: Record<string, number> = {};
        for (const p of positions ?? []) holdings[p.outcome_id] = Number(p.shares);
        return { balance: profile ? Number(profile.balance) : null, holdings };
      },
      {
        fallbackData:
          initialBalance !== undefined || initialHoldings
            ? { balance: initialBalance ?? null, holdings: initialHoldings ?? {} }
            : undefined,
      }
    );
  const balance = balanceAndHoldings?.balance ?? null;
  const holdings = balanceAndHoldings?.holdings ?? {};

  const [outcomeId, setOutcomeId] = useState(outcomes[0]?.id ?? "");
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [refinedPreview, setRefinedPreview] = useState<TradePreview | null>(null);
  const [refinedFor, setRefinedFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  // Drives the neon pulse-ring on the card border after a fill — see
  // .trade-pulse / --animate-pulse-ring in app/globals.css. Cleared via
  // onAnimationEnd rather than a timer, so it can never desync from the
  // actual CSS animation duration.
  const [justTraded, setJustTraded] = useState(false);

  const qVec = outcomes.map((o) => o.q);
  const idx = outcomes.findIndex((o) => o.id === outcomeId);
  const held = holdings[outcomeId] ?? 0;

  const qKey = qVec.join(",");

  // The server-refined quote below (refineOnBlur) is only ever as fresh as
  // the moment it was fetched. It used to keep being shown/submitted even
  // after the live price had since moved (someone else trading, or just
  // the next snapshot poll tick) — that stale, frozen quote was the actual
  // cause of "the price moved" trade rejections, not genuine last-second
  // slippage. Invalidate it the instant the live q changes, so `preview`
  // below falls back to the always-current local calculation instead of a
  // number that silently stopped updating.
  const [lastQKeyForRefine, setLastQKeyForRefine] = useState(qKey);
  if (qKey !== lastQKeyForRefine) {
    setLastQKeyForRefine(qKey);
    setRefinedPreview(null);
    setRefinedFor(null);
  }

  // Both modes now take an exact share count (buy used to take a points
  // budget and solve for shares — see previewBuy's comment context: a
  // price move between typing and submitting silently changed how many
  // shares that budget bought, which is what actually broke buys, not
  // slippage protection itself). Pegging both to shares means the
  // quantity you asked for never moves; only its estimated cost does.
  const localPreview = useMemo<TradePreview | null>(() => {
    const n = Number(amount);
    if (!amount || Number.isNaN(n) || n <= 0 || idx < 0) return null;
    return mode === "buy" ? previewBuy(qVec, b, idx, n) : previewSell(qVec, b, idx, n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, mode, idx, b, qKey]);

  const preview = refinedFor === amount ? refinedPreview ?? localPreview : localPreview;

  async function refineOnBlur() {
    if (!localPreview || idx < 0 || localPreview.shares === 0) return;
    const forAmount = amount;
    const { data, error } = await supabase.rpc("quote_trade", {
      p_outcome_id: outcomeId,
      p_shares: localPreview.shares,
    });
    if (!error && data) {
      setRefinedPreview({
        ...localPreview,
        cost: Number(data.cost),
        priceAfter: Number(data.price_after),
      });
      setRefinedFor(forAmount);
    }
  }

  async function submit() {
    if (!preview || idx < 0) return;
    setBusy(true);
    setError(null);
    setSuccess(null);

    const shares = round6(mode === "buy" ? preview.shares : -Math.abs(preview.shares));
    // `preview` is always the freshest known quote now (see the
    // lastQKeyForRefine reset above), so this only needs to absorb the
    // network round-trip to execute_trade, not compensate for a preview
    // that's been silently stale for a while — 5% is generous enough to
    // not false-positive on that gap, while still catching a genuinely
    // wild move (e.g. a burst of other trades landing in that window).
    const p_max_cost = mode === "buy" ? preview.cost * 1.05 : null;

    const { data, error } = await supabase.rpc("execute_trade", {
      p_outcome_id: outcomeId,
      p_shares: shares,
      p_max_cost,
    });

    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    const result = data as { cost: number; balance: number; price_after: number };
    setSuccess(
      mode === "buy"
        ? `Bought ${formatShares(shares)} shares for ${formatPoints(result.cost)} pts.`
        : `Sold ${formatShares(-shares)} shares for ${formatPoints(-result.cost)} pts.`
    );
    mutateBalanceAndHoldings(
      (prev) => ({
        balance: result.balance,
        holdings: { ...(prev?.holdings ?? {}), [outcomeId]: (prev?.holdings?.[outcomeId] ?? 0) + shares },
      }),
      { revalidate: false }
    );
    if (userId) {
      globalMutate(BALANCE_SWR_KEY(userId), result.balance, { revalidate: false });
    }
    // Nudge the shared snapshot poll to revalidate early. Low-value on its
    // own here — the CDN object is only rewritten on Supabase Cron's own
    // ~2s clock, not on demand, so this often just re-fetches the same
    // stale object faster — but harmless, and the local price recompute
    // below is what actually makes the odds panel update instantly.
    globalMutate(PRIMARY_URL);

    // Every outcome's price moves the instant this one trades (LMSR is
    // zero-sum coupled) — recompute the full vector locally from the same
    // updated q so the whole odds panel reflects it now, not just the
    // traded outcome, without waiting for the next snapshot poll.
    const newQ = qVec.slice();
    newQ[idx] = (newQ[idx] ?? 0) + shares;
    const prices: Record<string, number> = {};
    outcomes.forEach((o, i) => {
      // Trust the server's own number for the traded outcome; recompute
      // the rest from the identical formula (lib/lmsr.ts mirrors the SQL).
      prices[o.id] = i === idx ? result.price_after : lmsrPrice(newQ, b, i);
    });

    setAmount("");
    setRefinedPreview(null);
    setRefinedFor(null);
    setJustTraded(true);
    onTraded?.({ prices, balance: result.balance });
  }

  const marketOpen = status === "open";

  if (userId === undefined) {
    return (
      <div className="flex h-48 items-center justify-center border-2 border-white/20 bg-white/5">
        <LoadingLogo />
      </div>
    );
  }

  if (!marketOpen || userId === null) {
    return (
      <div className="border-2 border-white bg-black p-5 text-center shadow-brutal space-y-2">
        <div className="flex items-center justify-center gap-1.5 font-mono text-xs font-bold uppercase text-acid">
          <span className="h-1.5 w-1.5 bg-acid" />
          <span>Market {status === "resolved" ? "Resolved" : "Concluded"}</span>
        </div>
        <p className="font-mono text-xs text-steel">
          Trading has officially ended for BITS Predict 2026. Final odds and price history are archived on this page.
        </p>
      </div>
    );
  }

  // Max shares the current balance can afford at today's price — inverse
  // of previewBuy (given a cost budget, how many shares does that buy),
  // which sharesForPoints already solves for.
  const maxBuyShares = balance !== null && idx >= 0 ? Math.floor(sharesForPoints(qVec, b, idx, balance).shares) : 0;

  const setMaxAmount = () => {
    if (mode === "buy") {
      setAmount(String(maxBuyShares));
    } else {
      setAmount(String(held));
    }
  };

  return (
    <div
      className={`border-2 border-white bg-black p-4 shadow-brutal ${justTraded ? "trade-pulse" : ""}`}
      onAnimationEnd={() => setJustTraded(false)}
    >
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-3 border-b-2 border-white/20 pb-3">
        <div className="flex border-2 border-white/30 p-0.5 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("buy");
              setError(null);
              setSuccess(null);
            }}
            className={`px-3.5 py-1 font-bold uppercase transition-colors ${
              mode === "buy" ? "bg-acid text-black" : "text-steel hover:text-foreground"
            }`}
          >
            Buy
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("sell");
              setError(null);
              setSuccess(null);
            }}
            className={`px-3.5 py-1 font-bold uppercase transition-colors ${
              mode === "sell" ? "bg-crimson text-black" : "text-steel hover:text-foreground"
            }`}
          >
            Sell
          </button>
        </div>

        <div className="text-right font-mono text-xs text-steel">
          BAL: <strong className="tabular-nums text-foreground">{formatPoints(balance ?? 0)}</strong> PTS
        </div>
      </div>

      {/* Outcome Selectors */}
      <div className="my-3 space-y-1.5">
        <div className="font-mono text-[11px] font-bold uppercase text-steel">Select Outcome</div>
        <div className="flex flex-wrap gap-1.5">
          {outcomes.map((o) => {
            const isSelected = o.id === outcomeId;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setOutcomeId(o.id)}
                className={`border-2 px-2.5 py-1.5 font-mono text-xs transition-colors ${
                  isSelected
                    ? "border-cyan bg-cyan font-bold text-black"
                    : "border-white/30 bg-black text-steel hover:border-white/60 hover:text-foreground"
                }`}
              >
                <span>{o.label}</span> · <span className="font-bold">{formatPrice(o.price)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {mode === "sell" && (
        <div className="mb-2 border border-white/20 bg-white/5 px-2.5 py-1 font-mono text-xs text-steel">
          Current holdings: <strong className="text-foreground">{formatShares(held)}</strong> shares
        </div>
      )}

      {/* Amount Input & Preset Chips */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[11px] text-steel">
          <label htmlFor="amount-input" className="uppercase">
            {mode === "buy" ? "Shares to buy" : "Shares to sell"}
          </label>
          <div className="flex items-center gap-1">
            <button type="button" onClick={setMaxAmount} className="px-1.5 py-0.5 font-bold text-cyan hover:text-foreground">
              MAX
            </button>
          </div>
        </div>

        <input
          id="amount-input"
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError(null);
            setSuccess(null);
          }}
          onBlur={refineOnBlur}
          placeholder={mode === "buy" ? `max ${formatShares(maxBuyShares)}` : `max ${formatShares(held)}`}
          className="w-full border-2 border-white/30 bg-black px-3 py-2 font-mono text-sm text-foreground placeholder-steel focus:border-acid focus:outline-none"
        />
      </div>

      {/* Quote Preview */}
      {preview && (
        <dl className="mt-3 space-y-1 border-2 border-white/20 bg-white/5 p-2.5 font-mono text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-steel">{mode === "buy" ? "Est. Cost" : "Est. Return"}</dt>
            <dd className="font-bold tabular-nums text-foreground">
              {mode === "buy" ? `${formatPoints(preview.cost)} pts` : `${formatPoints(-preview.cost)} pts`}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-steel">Avg Price</dt>
            <dd className="tabular-nums text-foreground">{formatPrice(preview.avgPrice)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-steel">New Market Price</dt>
            <dd className="tabular-nums text-foreground">{formatPrice(preview.priceAfter)}</dd>
          </div>
          {mode === "buy" && (
            <div className="flex items-center justify-between border-t-2 border-white/10 pt-1 font-bold text-acid">
              <dt>Potential Payout</dt>
              <dd className="tabular-nums">{formatShares(preview.shares)} pts if winner</dd>
            </div>
          )}
        </dl>
      )}

      {error && <p className="mt-2 font-mono text-xs font-bold text-crimson">{error}</p>}
      {success && <p className="mt-2 font-mono text-xs font-bold text-acid">{success}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={
          busy ||
          !preview ||
          preview.shares === 0 ||
          (mode === "sell" && Number(amount) > held) ||
          (mode === "buy" && preview.cost > (balance ?? 0))
        }
        className={`mt-3 w-full border-2 py-2.5 font-mono text-xs font-bold uppercase transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40 ${
          mode === "buy" ? "border-acid bg-acid text-black shadow-brutal-acid" : "border-crimson bg-crimson text-black shadow-brutal"
        }`}
      >
        {busy ? "Processing…" : mode === "buy" ? `Buy ${outcomes.find((o) => o.id === outcomeId)?.label ?? ""}` : `Sell ${outcomes.find((o) => o.id === outcomeId)?.label ?? ""}`}
      </button>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSnapshot } from "@/lib/useSnapshot";
import { signInWithGoogle } from "@/app/auth/actions";
import { updateUsernameAction, type UsernameActionResult } from "@/app/portfolio/actions";
import { formatPoints, formatShares, formatPrice } from "@/lib/format";
import { Logo } from "@/components/Logo";
import type { Snapshot } from "@/lib/types";

export type PortfolioPosition = {
  outcome_id: string;
  market_id: string;
  shares: number;
  markets: { slug: string; question: string; status: string } | null;
  outcomes: { label: string } | null;
};

const STARTING_GRANT = 10000;

type Props = {
  userId: string | null;
  initialDisplayName: string;
  initialBalance: number | null;
  initialPositions: PortfolioPosition[];
  initialSnapshot?: Snapshot;
};

export default function PortfolioClient({
  userId,
  initialDisplayName,
  initialBalance,
  initialPositions,
  initialSnapshot,
}: Props) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const { snapshot } = useSnapshot(initialSnapshot);

  const [usernameState, usernameAction, isPending] = useActionState<
    UsernameActionResult | null,
    FormData
  >(async (prev, formData) => {
    const res = await updateUsernameAction(prev, formData);
    if (res.ok) {
      setDisplayName(res.username);
      setIsEditingUsername(false);
    }
    return res;
  }, null);

  if (userId === null) {
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <Logo size={40} className="mx-auto text-acid" />
        <h1 className="mt-3 text-lg font-bold uppercase text-foreground">Trader Portfolio</h1>
        <p className="mb-4 mt-1 font-mono text-xs text-steel">
          Sign in with your campus Google account to view your portfolio and open positions.
        </p>
        <form action={signInWithGoogle}>
          <button type="submit" className="border-2 border-acid bg-acid px-4 py-2 font-mono text-xs font-bold uppercase text-black">
            Sign in with Google
          </button>
        </form>
      </main>
    );
  }

  const priceByOutcome = new Map<string, number>();
  for (const m of snapshot?.markets ?? []) {
    for (const o of m.outcomes) priceByOutcome.set(o.id, o.price);
  }

  const holdingsValue = initialPositions.reduce(
    (sum, p) => sum + p.shares * (priceByOutcome.get(p.outcome_id) ?? 0),
    0
  );
  const netWorth = (initialBalance ?? 0) + holdingsValue;
  const pnl = netWorth - STARTING_GRANT;

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <div className="flex items-center gap-3 border-b-2 border-white pb-4">
        <Logo size={36} className="shrink-0 text-acid" />
        <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">Portfolio</h1>
      </div>

      {/* Trader Identity Card */}
      <div className="border-2 border-white bg-black p-4 shadow-brutal">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-steel">
              Trader Handle
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-base font-bold text-foreground">@{displayName || "anonymous"}</span>
              {!isEditingUsername && (
                <button
                  type="button"
                  onClick={() => setIsEditingUsername(true)}
                  className="px-2 py-0.5 font-mono text-xs text-steel hover:text-acid"
                >
                  Edit handle
                </button>
              )}
            </div>
          </div>
          <div className="text-right font-mono text-[11px] text-steel">
            Real name and email are kept strictly private.
          </div>
        </div>

        {isEditingUsername && (
          <form action={usernameAction} className="mt-3 space-y-2 border-t-2 border-white/20 pt-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 font-mono text-xs text-steel">
                  @
                </span>
                <input
                  type="text"
                  name="username"
                  defaultValue={displayName}
                  placeholder="new_handle"
                  pattern="[a-zA-Z0-9_]{3,20}"
                  maxLength={20}
                  required
                  className="w-full border-2 border-white/30 bg-black py-1.5 pl-6 pr-3 font-mono text-xs text-foreground placeholder-steel focus:border-acid focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isPending}
                className="border-2 border-acid bg-acid px-3 py-1.5 font-mono text-xs font-bold uppercase text-black disabled:opacity-50"
              >
                {isPending ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setIsEditingUsername(false)}
                className="border-2 border-white/30 px-3 py-1.5 font-mono text-xs uppercase text-steel hover:border-white/60 hover:text-foreground"
              >
                Cancel
              </button>
            </div>
            <p className="font-mono text-[11px] text-steel">
              3–20 characters. Letters, numbers, and underscores only.
            </p>
            {usernameState && !usernameState.ok && (
              <p className="font-mono text-xs font-bold text-crimson">{usernameState.error}</p>
            )}
          </form>
        )}
      </div>

      {/* Account Balance & P&L Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Available Cash" value={`${formatPoints(initialBalance ?? 0)} pts`} />
        <Stat label="Total Net Worth" value={`${formatPoints(netWorth)} pts`} />
        <Stat
          label="All-Time P&L"
          value={`${pnl >= 0 ? "+" : ""}${formatPoints(pnl)} pts`}
          tone={pnl >= 0 ? "positive" : "negative"}
        />
      </div>

      {/* Open Positions List */}
      <div>
        <h2 className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-steel">
          Open Positions ({initialPositions.length})
        </h2>
        {initialPositions.length === 0 ? (
          <div className="border-2 border-dashed border-white/30 p-6 text-center font-mono text-xs text-steel">
            No active positions yet. Explore open election markets to place predictions.
          </div>
        ) : (
          <div className="border-2 border-white bg-black shadow-brutal">
            <ul className="divide-y divide-white/10">
              {initialPositions.map((p) => {
                const price = priceByOutcome.get(p.outcome_id) ?? 0;
                const value = p.shares * price;
                return (
                  <li key={p.outcome_id} className="flex items-center justify-between gap-3 px-4 py-3 font-mono text-xs">
                    <div className="min-w-0">
                      <Link href={`/m/${p.markets?.slug ?? ""}`} className="font-bold text-foreground hover:text-acid">
                        {p.markets?.question ?? "Unknown market"}
                      </Link>
                      <div className="mt-0.5 text-steel">
                        <span className="font-medium text-foreground">{p.outcomes?.label ?? "—"}</span> ·{" "}
                        <span className="tabular-nums">{formatShares(p.shares)} sh</span> @{" "}
                        <span className="tabular-nums">{formatPrice(price)}</span>
                      </div>
                    </div>
                    <div className="shrink-0 font-bold tabular-nums text-foreground">
                      {formatPoints(value)} pts
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "positive" | "negative";
}) {
  return (
    <div className="border-2 border-white/30 bg-black p-3.5">
      <div className="font-mono text-[11px] font-bold uppercase text-steel">{label}</div>
      <div
        className={`mt-1 font-mono text-base font-bold tabular-nums ${
          tone === "positive" ? "text-acid" : tone === "negative" ? "text-crimson" : "text-foreground"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

"use client";

import { useSnapshot } from "@/lib/useSnapshot";
import { formatPoints } from "@/lib/format";
import { Logo } from "@/components/Logo";
import type { Snapshot } from "@/lib/types";

export default function LeaderboardClient({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot, error, isLoading } = useSnapshot(initialSnapshot);

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <div className="flex items-center gap-3 border-b-2 border-white pb-4">
        <Logo size={36} className="shrink-0 text-acid" />
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">Trader Leaderboard</h1>
          <p className="mt-0.5 font-mono text-xs text-steel">
            Ranked by total net worth (available points + open position values marked to current prices).
          </p>
        </div>
      </div>

      {/* See HomeClient.tsx: `isLoading` is true on mount regardless of
          fallbackData, so this must also check for missing data. */}
      {isLoading && !snapshot && <p className="font-mono text-xs text-steel">Loading rankings…</p>}
      {error && <p className="font-mono text-xs text-crimson">Failed to load leaderboard data.</p>}

      {snapshot && (
        <div className="border-2 border-white bg-black shadow-brutal">
          <ol className="divide-y divide-white/10">
            {snapshot.leaderboard.map((entry, i) => {
              const isTop3 = i < 3;
              return (
                <li
                  key={`${entry.display_name}-${i}`}
                  className="flex items-center justify-between px-4 py-3 font-mono text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-5 w-5 items-center justify-center border tabular-nums ${
                        i === 0
                          ? "border-acid bg-acid font-bold text-black"
                          : isTop3
                          ? "border-white/40 text-foreground"
                          : "border-white/10 text-steel"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="font-medium text-foreground">@{entry.display_name}</span>
                  </div>
                  <span className="font-bold tabular-nums text-foreground">
                    {formatPoints(entry.net_worth)} pts
                  </span>
                </li>
              );
            })}
            {snapshot.leaderboard.length === 0 && (
              <li className="p-6 text-center text-xs text-steel">No active traders on the leaderboard yet.</li>
            )}
          </ol>
        </div>
      )}
    </main>
  );
}

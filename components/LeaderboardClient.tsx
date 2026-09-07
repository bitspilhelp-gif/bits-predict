"use client";

import { useSnapshot } from "@/lib/useSnapshot";
import { LoadingLogo } from "@/components/Logo";
import LeaderboardView from "@/components/LeaderboardView";
import type { Snapshot } from "@/lib/types";

export default function LeaderboardClient({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot, error, isLoading } = useSnapshot(initialSnapshot);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 py-8">
      {isLoading && !snapshot && (
        <div className="flex min-h-[50vh] items-center justify-center">
          <LoadingLogo label="Loading final standings…" />
        </div>
      )}

      {error && (
        <div className="border-2 border-crimson bg-crimson/10 p-4 font-mono text-xs text-crimson">
          Failed to load leaderboard data. Please refresh.
        </div>
      )}

      {snapshot && (
        <LeaderboardView
          leaderboard={snapshot.leaderboard}
          title="Official Trader Leaderboard"
          subtitle="Final rankings from BITS Predict 2026. Ranked by total net worth marked to resolved market payouts."
          showPodium={true}
        />
      )}
    </main>
  );
}


"use client";

import { useMemo, useState } from "react";
import { formatPoints } from "@/lib/format";
import type { SnapshotLeaderboardEntry } from "@/lib/types";

type LeaderboardViewProps = {
  leaderboard: SnapshotLeaderboardEntry[];
  title?: string;
  subtitle?: string;
  showPodium?: boolean;
};

export default function LeaderboardView({
  leaderboard,
  title = "Final Trader Leaderboard",
  subtitle = "Official rankings based on final settled net worth (wallet points + resolved payout values).",
  showPodium = true,
}: LeaderboardViewProps) {
  const [search, setSearch] = useState("");

  const filteredEntries = useMemo(() => {
    if (!search.trim()) return leaderboard;
    const q = search.toLowerCase().trim().replace(/^@/, "");
    return leaderboard.filter((entry) => entry.display_name.toLowerCase().includes(q));
  }, [leaderboard, search]);

  const top1 = leaderboard[0];
  const top2 = leaderboard[1];
  const top3 = leaderboard[2];

  return (
    <section id="leaderboard" className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-white/20 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-acid" />
            <h2 className="text-xl font-bold uppercase tracking-tight text-foreground sm:text-2xl">
              {title}
            </h2>
          </div>
          <p className="mt-1 font-mono text-xs text-steel">{subtitle}</p>
        </div>

        <div className="font-mono text-xs text-steel">
          TOTAL TRADERS: <strong className="font-bold text-foreground">{leaderboard.length}</strong>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      {showPodium && leaderboard.length >= 3 && !search.trim() && (
        <div className="grid gap-4 sm:grid-cols-3">
          {/* 2nd Place */}
          {top2 && (
            <div className="order-2 flex flex-col justify-between border-2 border-cyan/60 bg-black p-4 shadow-brutal sm:order-1 sm:mt-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="border border-cyan/50 bg-cyan/10 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan">
                    🥈 2nd Place
                  </span>
                  <span className="font-mono text-[10px] uppercase text-steel">Runner-Up</span>
                </div>
                <div className="mt-3 truncate font-mono text-lg font-bold text-foreground">
                  @{top2.display_name}
                </div>
              </div>
              <div className="mt-4 border-t border-white/10 pt-3">
                <span className="font-mono text-[11px] uppercase text-steel">Final Net Worth</span>
                <div className="font-mono text-xl font-extrabold tabular-nums text-cyan">
                  {formatPoints(top2.net_worth)} <span className="text-xs font-normal">PTS</span>
                </div>
              </div>
            </div>
          )}

          {/* 1st Place - Champion */}
          {top1 && (
            <div className="order-1 flex flex-col justify-between border-2 border-acid bg-black p-5 shadow-brutal-acid sm:order-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="border border-acid bg-acid px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-black">
                    👑 1st Place · Champion
                  </span>
                  <span className="font-mono text-[11px] font-bold uppercase text-acid">Campus Oracle</span>
                </div>
                <div className="mt-3 truncate font-mono text-2xl font-extrabold text-acid">
                  @{top1.display_name}
                </div>
              </div>
              <div className="mt-4 border-t border-acid/30 pt-3">
                <span className="font-mono text-[11px] uppercase text-steel">Final Net Worth</span>
                <div className="font-mono text-2xl font-black tabular-nums text-foreground">
                  {formatPoints(top1.net_worth)} <span className="text-sm font-bold text-acid">PTS</span>
                </div>
              </div>
            </div>
          )}

          {/* 3rd Place */}
          {top3 && (
            <div className="order-3 flex flex-col justify-between border-2 border-violet/60 bg-black p-4 shadow-brutal sm:order-3 sm:mt-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="border border-violet/50 bg-violet/10 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-violet">
                    🥉 3rd Place
                  </span>
                  <span className="font-mono text-[10px] uppercase text-steel">Podium</span>
                </div>
                <div className="mt-3 truncate font-mono text-lg font-bold text-foreground">
                  @{top3.display_name}
                </div>
              </div>
              <div className="mt-4 border-t border-white/10 pt-3">
                <span className="font-mono text-[11px] uppercase text-steel">Final Net Worth</span>
                <div className="font-mono text-xl font-extrabold tabular-nums text-violet">
                  {formatPoints(top3.net_worth)} <span className="text-xs font-normal">PTS</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Standings Table Card */}
      <div className="border-2 border-white bg-black shadow-brutal">
        {/* Search Bar */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-white/20 bg-white/5 p-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-steel">
            <span>Standings Roster</span>
            <span className="text-white/20">/</span>
            <span className="text-foreground">{filteredEntries.length} traders</span>
          </div>

          <div className="relative w-full max-w-xs">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="SEARCH @USERNAME…"
              className="w-full border-2 border-white/30 bg-black py-1 pl-3 pr-8 font-mono text-xs uppercase text-foreground placeholder-steel focus:border-acid focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-steel hover:text-crimson"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Table / List */}
        <ol className="divide-y divide-white/10">
          {filteredEntries.map((entry, index) => {
            // Find original overall rank
            const rank = leaderboard.findIndex((item) => item.display_name === entry.display_name) + 1;
            const isRank1 = rank === 1;
            const isRank2 = rank === 2;
            const isRank3 = rank === 3;
            const isTop10 = rank <= 10;

            return (
              <li
                key={`${entry.display_name}-${rank}`}
                className={`flex items-center justify-between px-4 py-3 font-mono text-xs transition-colors hover:bg-white/5 ${
                  isRank1 ? "bg-acid/5" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-6 w-6 items-center justify-center border font-mono text-[11px] font-bold tabular-nums ${
                      isRank1
                        ? "border-acid bg-acid text-black"
                        : isRank2
                        ? "border-cyan bg-cyan/20 text-cyan"
                        : isRank3
                        ? "border-violet bg-violet/20 text-violet"
                        : isTop10
                        ? "border-white/40 bg-white/5 text-foreground"
                        : "border-white/10 text-steel"
                    }`}
                  >
                    {rank}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">@{entry.display_name}</span>
                    {isRank1 && (
                      <span className="hidden border border-acid/50 bg-acid/10 px-1.5 py-0.2 text-[9px] uppercase tracking-wider text-acid sm:inline-block">
                        Champion
                      </span>
                    )}
                    {isRank2 && (
                      <span className="hidden border border-cyan/50 bg-cyan/10 px-1.5 py-0.2 text-[9px] uppercase tracking-wider text-cyan sm:inline-block">
                        2nd
                      </span>
                    )}
                    {isRank3 && (
                      <span className="hidden border border-violet/50 bg-violet/10 px-1.5 py-0.2 text-[9px] uppercase tracking-wider text-violet sm:inline-block">
                        3rd
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      isRank1 ? "text-acid" : isRank2 ? "text-cyan" : isRank3 ? "text-violet" : "text-foreground"
                    }`}
                  >
                    {formatPoints(entry.net_worth)}
                  </span>
                  <span className="font-mono text-[10px] text-steel">PTS</span>
                </div>
              </li>
            );
          })}

          {filteredEntries.length === 0 && (
            <li className="p-8 text-center font-mono text-xs text-steel">
              No traders matching &quot;{search}&quot;.
            </li>
          )}
        </ol>
      </div>
    </section>
  );
}

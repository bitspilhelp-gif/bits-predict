import Link from "next/link";
import { formatPoints } from "@/lib/format";

type ThankYouBannerProps = {
  totalVolume: number;
  marketCount: number;
  traderCount: number;
  topTraderName?: string;
  topTraderPoints?: number;
};

export default function ThankYouBanner({
  totalVolume,
  marketCount,
  traderCount,
  topTraderName,
  topTraderPoints,
}: ThankYouBannerProps) {
  return (
    <section className="relative overflow-hidden border-2 border-acid bg-black p-6 shadow-brutal-acid sm:p-8">
      {/* Decorative cyber grid accent in background */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-acid/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-cyan/10 blur-3xl" />

      <div className="relative z-10 space-y-6">
        {/* Status Badge */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex items-center gap-1.5 border border-acid bg-acid px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-black">
            <span className="h-2 w-2 animate-ping bg-black" />
            <span>Official Conclusion</span>
          </span>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-cyan">
            BITS Predict 2026
          </span>
        </div>

        {/* Title */}
        <div>
          <h1 className="text-3xl font-extrabold uppercase tracking-tight text-foreground sm:text-4xl md:text-5xl">
            That&apos;s a Wrap! <span className="text-acid">Thank You, BITS Pilani!</span>
          </h1>
          <p className="mt-3 max-w-3xl font-mono text-xs leading-relaxed text-steel sm:text-sm">
            The Students&apos; Union elections are decided, the trading floor has closed, and the predictions are sealed in campus history. 
            From late-night price swings on the SU President &amp; General Secretary races to fierce hostel and mess rep battles across VK, Gandhi, Malaviya, and Shankar, 
            hundreds of BITSians came together to test their foresight and market conviction.
          </p>
          <p className="mt-2 max-w-3xl font-mono text-xs leading-relaxed text-steel sm:text-sm">
            Huge appreciation to every trader, strategist, candidate, and spectator who made BITS Pilani&apos;s first play-money prediction market vibrant, dynamic, and unforgettable. 
            All markets are officially closed and settled.
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="border-2 border-white/20 bg-white/5 p-3 sm:p-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-steel">
              Total Volume Traded
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-foreground sm:text-xl">
              {formatPoints(totalVolume)} <span className="text-xs font-normal text-acid">PTS</span>
            </div>
          </div>

          <div className="border-2 border-white/20 bg-white/5 p-3 sm:p-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-steel">
              Settled Markets
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-cyan sm:text-xl">
              {marketCount} <span className="text-xs font-normal text-steel">Races</span>
            </div>
          </div>

          <div className="border-2 border-white/20 bg-white/5 p-3 sm:p-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-steel">
              Campus Traders
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-foreground sm:text-xl">
              {traderCount} <span className="text-xs font-normal text-steel">Ranked</span>
            </div>
          </div>

          <div className="border-2 border-acid/40 bg-acid/10 p-3 sm:p-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-acid">
              Campus Oracle (1st)
            </div>
            <div className="mt-1 truncate font-mono text-lg font-bold text-acid sm:text-xl">
              @{topTraderName ?? "trader"}
            </div>
            {topTraderPoints !== undefined && (
              <div className="font-mono text-[11px] tabular-nums text-foreground">
                {formatPoints(topTraderPoints)} PTS
              </div>
            )}
          </div>
        </div>

        {/* Quick Nav Anchors */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href="#leaderboard"
            className="flex items-center gap-2 border-2 border-acid bg-acid px-4 py-2 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            <span>🏆 Final Leaderboard</span>
            <span>↓</span>
          </a>
          <a
            href="#markets"
            className="flex items-center gap-2 border-2 border-white/40 bg-black px-4 py-2 font-mono text-xs font-bold uppercase text-foreground transition-colors hover:border-white hover:bg-white/10"
          >
            <span>📊 Concluded Market Archives</span>
            <span>↓</span>
          </a>
          <Link
            href="/learn"
            className="font-mono text-xs font-bold uppercase text-cyan hover:underline"
          >
            How the LMSR Market Worked →
          </Link>
        </div>
      </div>
    </section>
  );
}

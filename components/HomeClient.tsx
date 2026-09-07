"use client";

import { useMemo, useState } from "react";
import { useSnapshot } from "@/lib/useSnapshot";
import MarketCard from "@/components/MarketCard";
import FeaturedHero from "@/components/FeaturedHero";
import ThankYouBanner from "@/components/ThankYouBanner";
import LeaderboardView from "@/components/LeaderboardView";
import { Logo, LoadingLogo } from "@/components/Logo";
import type { Snapshot, SnapshotMarket } from "@/lib/types";
import { formatPoints } from "@/lib/format";

type CategoryId = "su" | "hrep" | "drep" | "mrep" | "hsr";

function getMarketCategory(m: SnapshotMarket): CategoryId | "other" {
  const cat = (m.category ?? "").toLowerCase();
  const slug = (m.slug ?? "").toLowerCase();
  const q = (m.question ?? "").toLowerCase();

  if (
    cat.includes("president") ||
    cat.includes("general secretary") ||
    cat.includes("su") ||
    slug.startsWith("su-") ||
    q.includes("president") ||
    q.includes("general secretary") ||
    q.includes("students' union") ||
    q.includes("students union")
  ) {
    return "su";
  }

  if (
    cat.includes("sports") ||
    cat.includes("hsr") ||
    slug.startsWith("hsr-") ||
    q.includes("sports representative") ||
    q.includes("hsr")
  ) {
    return "hsr";
  }

  if (
    cat.includes("hostel") ||
    cat.includes("hrep") ||
    cat.includes("h-rep") ||
    slug.startsWith("hrep-") ||
    q.includes("hostel representative") ||
    q.includes("h-rep")
  ) {
    return "hrep";
  }

  if (
    cat.includes("day scholar") ||
    cat.includes("drep") ||
    cat.includes("d-rep") ||
    slug.startsWith("drep-") ||
    q.includes("day scholar") ||
    q.includes("d-rep")
  ) {
    return "drep";
  }

  if (
    cat.includes("mess") ||
    cat.includes("mrep") ||
    cat.includes("m-rep") ||
    slug.startsWith("mrep-") ||
    q.includes("mess representative") ||
    q.includes("m-rep")
  ) {
    return "mrep";
  }

  return "other";
}

type PageTab = "su" | "mrep" | "hrep" | "hsr" | "drep";

type CategoryTabDef = { id: string; label: string; emptyTitle: string; emptyBody: string };

const SU_TAB_DEF: CategoryTabDef = {
  id: "su",
  label: "SU",
  emptyTitle: "No Other SU Markets",
  emptyBody: "Other Students' Union markets are archived.",
};

const CATEGORY_TABS: { id: "mrep" | "hrep" | "hsr" | "drep"; label: string; emptyTitle: string; emptyBody: string }[] = [
  {
    id: "mrep",
    label: "M-Rep",
    emptyTitle: "Mess Representative (M-Rep) Markets",
    emptyBody: "Nominations & results archive for Mess Representatives.",
  },
  {
    id: "hrep",
    label: "H-Rep",
    emptyTitle: "Hostel Representative (H-Rep) Markets",
    emptyBody: "Nominations & results archive for Hostel Representatives.",
  },
  {
    id: "hsr",
    label: "HSR",
    emptyTitle: "Hostel Sports Representative (HSR) Markets",
    emptyBody: "Sports Representative election markets archive.",
  },
  {
    id: "drep",
    label: "D-Rep",
    emptyTitle: "Day Scholar Representative (D-Rep) Markets",
    emptyBody: "Day Scholar Representative election archive.",
  },
];

function matchesSearch(m: SnapshotMarket, query: string): boolean {
  const q = query.toLowerCase();
  return (
    m.question.toLowerCase().includes(q) ||
    m.outcomes.some((o) => o.label.toLowerCase().includes(q)) ||
    Boolean(m.category?.toLowerCase().includes(q))
  );
}

function CategoryTabPanel({
  def,
  markets,
}: {
  def: CategoryTabDef;
  markets: SnapshotMarket[];
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return markets;
    return markets.filter((m) => matchesSearch(m, search));
  }, [markets, search]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 border-2 border-white/20 bg-black px-4 py-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-steel">Search {def.label}</span>
        <div className="relative max-w-xs flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`FILTER ${def.label} MARKETS…`}
            className="w-full border-2 border-white/30 bg-black py-1.5 pl-3 pr-8 font-mono text-xs uppercase text-foreground placeholder-steel focus:border-acid focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-steel hover:text-crimson"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {filtered.map((m) => (
            <MarketCard key={m.id} market={m} />
          ))}
        </section>
      ) : (
        <div className="border-2 border-dashed border-white/30 p-8 text-center">
          {search.trim() ? (
            <div className="space-y-1">
              <h3 className="font-mono text-sm font-bold uppercase text-foreground">No markets found</h3>
              <p className="font-mono text-xs text-steel">Try a different search term.</p>
            </div>
          ) : (
            <div className="space-y-1">
              <h3 className="font-mono text-sm font-bold uppercase text-foreground">{def.emptyTitle}</h3>
              <p className="font-mono text-xs text-steel">{def.emptyBody}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function HomeClient({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot, error, isLoading } = useSnapshot(initialSnapshot);
  const [activeTab, setActiveTab] = useState<PageTab>("su");

  const markets = useMemo(() => snapshot?.markets ?? [], [snapshot]);

  const marketsByCategory = useMemo(() => {
    const map: Record<string, SnapshotMarket[]> = { su: [], mrep: [], hrep: [], hsr: [], drep: [] };
    for (const m of markets) {
      const cat = getMarketCategory(m);
      if (cat in map) map[cat].push(m);
    }
    return map;
  }, [markets]);

  const otherSuMarkets = useMemo(
    () => marketsByCategory.su.filter((m) => m.slug !== "su-president-2026" && m.slug !== "su-gensec-2026"),
    [marketsByCategory]
  );

  const totalVolume = useMemo(() => markets.reduce((acc, m) => acc + (m.volume_24h ?? 0), 0), [markets]);

  const tabCounts = useMemo(() => {
    const counts: Record<PageTab, number> = { su: 0, mrep: 0, hrep: 0, hsr: 0, drep: 0 };
    for (const m of markets) {
      const cat = getMarketCategory(m);
      if (cat === "su" || cat === "mrep" || cat === "hrep" || cat === "hsr" || cat === "drep") {
        counts[cat]++;
      }
    }
    return counts;
  }, [markets]);

  if (isLoading && !snapshot) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center p-4">
        <LoadingLogo label="Loading BITS Predict archive…" />
      </main>
    );
  }

  if (error || !snapshot) {
    return (
      <main className="mx-auto max-w-5xl p-4 font-mono text-sm text-crimson">
        COULDN&apos;T LOAD SNAPSHOT. PLEASE REFRESH THE PAGE.
      </main>
    );
  }

  const tabs: { id: PageTab; label: string; count: number }[] = [
    { id: "su", label: "SU", count: tabCounts.su },
    { id: "mrep", label: "M-Rep", count: tabCounts.mrep },
    { id: "hrep", label: "H-Rep", count: tabCounts.hrep },
    { id: "hsr", label: "HSR", count: tabCounts.hsr },
    { id: "drep", label: "D-Rep", count: tabCounts.drep },
  ];

  const topTrader = snapshot.leaderboard[0];

  return (
    <main className="mx-auto max-w-5xl space-y-10 p-4 py-8">
      {/* 1. Thank You Note Banner */}
      <ThankYouBanner
        totalVolume={totalVolume}
        marketCount={markets.length}
        traderCount={snapshot.leaderboard.length}
        topTraderName={topTrader?.display_name}
        topTraderPoints={topTrader?.net_worth}
      />

      {/* 2. Official Leaderboard Front and Center */}
      <LeaderboardView
        leaderboard={snapshot.leaderboard}
        title="Official Trader Leaderboard"
        subtitle="Final rankings marked to resolved election outcomes & final portfolio net worth."
        showPodium={true}
      />

      {/* 3. Concluded Markets Section */}
      <section id="markets" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-white/20 pb-3">
          <div className="flex items-center gap-3">
            <Logo size={32} className="shrink-0 text-cyan" />
            <div>
              <h2 className="text-xl font-bold uppercase tracking-tight text-foreground sm:text-2xl">
                Concluded Election Markets
              </h2>
              <p className="mt-0.5 font-mono text-xs text-steel">
                Browse final odds, winning candidates, and probability histories across all union races.
              </p>
            </div>
          </div>
          <div className="font-mono text-xs text-steel">
            <span>
              <strong className="font-bold text-foreground">{markets.length}</strong> MARKETS ARCHIVED
            </span>
            <span className="mx-2 text-white/20">·</span>
            <span>
              <strong className="font-bold text-acid">{formatPoints(totalVolume)}</strong> PTS TOTAL VOL
            </span>
          </div>
        </div>

        {/* Horizontal Category Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 border-2 px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
                  isActive
                    ? "border-acid bg-acid text-black shadow-brutal-acid"
                    : "border-white/30 bg-black text-steel hover:border-white hover:text-foreground"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 text-[10px] tabular-nums ${
                    isActive ? "bg-black/20 text-black" : "bg-white/10 text-steel"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {activeTab === "su" && <FeaturedHero markets={markets} />}
        {activeTab === "su" && <CategoryTabPanel def={SU_TAB_DEF} markets={otherSuMarkets} />}

        {CATEGORY_TABS.map(
          (def) =>
            activeTab === def.id && (
              <CategoryTabPanel key={def.id} def={def} markets={marketsByCategory[def.id]} />
            )
        )}
      </section>
    </main>
  );
}

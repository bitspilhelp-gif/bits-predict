"use client";

import { useMemo, useState } from "react";
import { useSnapshot } from "@/lib/useSnapshot";
import MarketCard from "@/components/MarketCard";
import FeaturedHero from "@/components/FeaturedHero";
import LiveRoundSection from "@/components/LiveRoundSection";
import { Logo, LoadingLogo } from "@/components/Logo";
import type { Snapshot, SnapshotMarket } from "@/lib/types";
import { formatPoints } from "@/lib/format";

type DashboardTab = "all" | "su" | "hrep" | "drep" | "mrep" | "hsr";

const TABS: { id: DashboardTab; label: string; short: string; description: string }[] = [
  {
    id: "all",
    label: "All Markets",
    short: "All",
    description: "All active campus election prediction markets.",
  },
  {
    id: "su",
    label: "SU Elections",
    short: "SU",
    description: "Students' Union Executive races: President & General Secretary.",
  },
  {
    id: "hrep",
    label: "Hostel Reps (H-Rep)",
    short: "H-Rep",
    description: "Hostel Representative elections across all 13 campus Bhawans.",
  },
  {
    id: "drep",
    label: "Day Scholar (D-Rep)",
    short: "D-Rep",
    description: "Day Scholar Representative election for non-hostelites.",
  },
  {
    id: "mrep",
    label: "Mess Reps (M-Rep)",
    short: "M-Rep",
    description: "Mess Representative elections for campus dining halls.",
  },
  {
    id: "hsr",
    label: "Hostel Sports (HSR)",
    short: "HSR",
    description: "Hostel Sports Representative races across Bhawans.",
  },
];

function getMarketCategory(m: SnapshotMarket): DashboardTab | "other" {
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

  if (
    cat.includes("sports") ||
    cat.includes("hsr") ||
    slug.startsWith("hsr-") ||
    q.includes("sports representative") ||
    q.includes("hsr")
  ) {
    return "hsr";
  }

  return "other";
}

export default function HomeClient({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot, error, isLoading } = useSnapshot(initialSnapshot);
  const [activeTab, setActiveTab] = useState<DashboardTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBhawan, setSelectedBhawan] = useState<string>("all");

  const markets = useMemo(() => snapshot?.markets ?? [], [snapshot]);

  const prezMarket = markets.find((m) => m.slug === "su-president-2026");
  const gensecMarket = markets.find((m) => m.slug === "su-gensec-2026");
  const hasLiveTrack = prezMarket?.status === "open" || gensecMarket?.status === "open";

  // Tab count calculations
  const counts = useMemo(() => {
    const map: Record<DashboardTab, number> = {
      all: 0,
      su: 0,
      hrep: 0,
      drep: 0,
      mrep: 0,
      hsr: 0,
    };

    for (const m of markets) {
      if (m.status !== "open") continue;
      map.all++;
      const tab = getMarketCategory(m);
      if (tab !== "other") {
        map[tab]++;
      }
    }
    return map;
  }, [markets]);

  // Filtered markets based on active tab, search, and bhawan — sorted by
  // 24h volume (most-traded first) so the grid reads as "what's hot",
  // rather than whatever order they were created in.
  const filteredOpenMarkets = useMemo(() => {
    return markets
      .filter((m) => {
        if (m.status !== "open") return false;

        // 1. Tab filter
        if (activeTab !== "all") {
          const tab = getMarketCategory(m);
          if (tab !== activeTab) return false;

          // Sub-filter for Bhawans under H-Rep
          if (activeTab === "hrep" && selectedBhawan !== "all") {
            const matchBhawan = m.question.toLowerCase().includes(selectedBhawan.toLowerCase());
            if (!matchBhawan) return false;
          }
        }

        // 2. Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesQuestion = m.question.toLowerCase().includes(q);
          const matchesOutcomes = m.outcomes.some((o) => o.label.toLowerCase().includes(q));
          const matchesCategory = m.category?.toLowerCase().includes(q);
          if (!matchesQuestion && !matchesOutcomes && !matchesCategory) return false;
        }

        return true;
      })
      .sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0));
  }, [markets, activeTab, selectedBhawan, searchQuery]);

  const settledMarkets = useMemo(() => {
    return markets.filter((m) => m.status !== "open").sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0));
  }, [markets]);

  const total24hVolume = useMemo(() => {
    return markets.reduce((acc, m) => acc + (m.volume_24h ?? 0), 0);
  }, [markets]);

  // SWR's `isLoading` is true on every fresh mount by default (it always
  // schedules a revalidation), independent of whether `fallbackData` is
  // already present — so this must check for the absence of data, not
  // just the loading flag, or SSR-prefetched pages would flash this
  // skeleton despite already having real content to show.
  if (isLoading && !snapshot) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center p-4">
        <LoadingLogo label="Loading markets…" />
      </main>
    );
  }

  if (error || !snapshot) {
    return (
      <main className="mx-auto max-w-5xl p-4 font-mono text-sm text-crimson">
        COULDN&apos;T LOAD MARKETS. PLEASE REFRESH THE PAGE.
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-white pb-4">
        <div className="flex items-center gap-3">
          <Logo size={36} className="shrink-0 text-acid" />
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">
              Election Markets
            </h1>
            <p className="mt-0.5 font-mono text-xs text-steel">
              Real-time LMSR prediction odds for BITS Pilani Students&apos; Union elections.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-steel">
          <span>
            <strong className="font-bold text-acid">{counts.all}</strong> ACTIVE MARKETS
          </span>
          <span className="text-white/20">·</span>
          <span>
            <strong className="font-bold text-foreground">{formatPoints(total24hVolume)}</strong> PTS 24H VOL
          </span>
        </div>
      </div>

      {/* Featured Executive Spotlight (Live President & GenSec Odds) */}
      <FeaturedHero markets={markets} />

      {/* Live Markets — 5-minute "who's leading" rounds on the two headline
          races, always visible regardless of which category tab is active
          below (same reasoning as the hero spotlight above it). */}
      {hasLiveTrack && (
        <section className="space-y-4 border-b-2 border-white/20 pb-6">
          <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">
            Live Markets
          </h2>
          {prezMarket && <LiveRoundSection parentMarket={prezMarket} roleTitle="SU President" />}
          {gensecMarket && <LiveRoundSection parentMarket={gensecMarket} roleTitle="SU General Secretary" />}
        </section>
      )}

      {/* Category Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 border-b-2 border-white/20 pb-3">
        {TABS.map((tab) => {
          const count = counts[tab.id];
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedBhawan("all");
              }}
              className={`flex items-center gap-1.5 border-2 px-3 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
                isActive
                  ? "border-acid bg-acid text-black"
                  : "border-white/30 text-steel hover:border-white hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] tabular-nums ${
                  isActive ? "bg-black/20 text-black" : "bg-white/10 text-steel"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Filter Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SEARCH CANDIDATE OR BHAWAN…"
            className="w-full border-2 border-white/30 bg-black py-1.5 pl-3 pr-8 font-mono text-xs uppercase text-foreground placeholder-steel focus:border-acid focus:outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-steel hover:text-crimson"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Bhawan Filter for H-Rep */}
      {activeTab === "hrep" && (
        <div className="flex flex-wrap items-center gap-1 font-mono text-xs">
          <span className="pr-1 text-steel">FILTER:</span>
          {[
            "all",
            "Ashok",
            "Bhagirath",
            "Budh",
            "CVR",
            "Gandhi",
            "Krishna",
            "Malviya",
            "Meera",
            "Ram",
            "Rana Pratap",
            "Shankar",
            "Vishwakarma",
            "Vyas",
          ].map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBhawan(b)}
              className={`border px-2 py-0.5 uppercase transition-colors ${
                selectedBhawan === b
                  ? "border-cyan bg-cyan font-bold text-black"
                  : "border-white/20 text-steel hover:border-white/50 hover:text-foreground"
              }`}
            >
              {b === "all" ? "All Bhawans" : b}
            </button>
          ))}
        </div>
      )}

      {/* Markets Grid */}
      {filteredOpenMarkets.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {filteredOpenMarkets.map((m) => (
            <MarketCard key={m.id} market={m} />
          ))}
        </section>
      ) : (
        /* Empty State */
        <div className="border-2 border-dashed border-white/30 p-8 text-center">
          {activeTab === "mrep" ? (
            <div className="space-y-1">
              <h3 className="font-mono text-sm font-bold uppercase text-foreground">
                Mess Representative (M-Rep) Markets
              </h3>
              <p className="font-mono text-xs text-steel">
                Nominations will appear here once officially declared by the Election Commission.
              </p>
            </div>
          ) : activeTab === "hsr" ? (
            <div className="space-y-1">
              <h3 className="font-mono text-sm font-bold uppercase text-foreground">
                Hostel Sports Representative (HSR) Markets
              </h3>
              <p className="font-mono text-xs text-steel">
                Sports Representative election markets will open once candidate lists are announced.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <h3 className="font-mono text-sm font-bold uppercase text-foreground">No markets found</h3>
              <p className="font-mono text-xs text-steel">Try changing your search query or category filter.</p>
            </div>
          )}
        </div>
      )}

      {/* Settled / Resolved Markets Section */}
      {settledMarkets.length > 0 && activeTab === "all" && (
        <section className="pt-4">
          <h2 className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-steel">
            Closed &amp; Resolved
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {settledMarkets.map((m) => (
              <MarketCard key={m.id} market={m} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

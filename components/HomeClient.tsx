"use client";

import { useMemo, useState } from "react";
import { useSnapshot } from "@/lib/useSnapshot";
import MarketCard from "@/components/MarketCard";
import FeaturedHero from "@/components/FeaturedHero";
import LiveRoundSection from "@/components/LiveRoundSection";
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

  // Checked before H-Rep: "Hostel Sports Representative" contains the
  // substring "hostel" too, so the loose H-Rep check below would catch
  // every HSR market first if these were in the other order — every HSR
  // market silently counted as H-Rep instead (confirmed live: this was
  // exactly the bug — H-Rep showing 25 instead of 13, HSR showing 0).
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

// Same Bhawan/Mess taxonomy the old per-tab filter used — reused here to
// group each section's markets by hostel/mess instead of filtering them.
const HOSTEL_NAMES = [
  "Ashok", "Bhagirath", "Budh", "CVR", "Gandhi", "Krishna", "Malviya",
  "Meera", "Ram", "Rana Pratap", "Shankar", "Vishwakarma", "Vyas",
];
const MESS_NAMES = ["VKB", "CVR", "RPA", "KG", "SV", "RB", "MAL", "SR", "Meera"];

function extractGroupName(question: string, names: string[]): string {
  const q = question.toLowerCase();
  for (const name of names) {
    if (q.includes(name.toLowerCase())) return name;
  }
  return "Other";
}

// Sections render below the SU hero + Live Markets, in this order. SU is
// deliberately excluded — it's already fully covered above. D-Rep has no
// groupNames since it's a single market with nothing to demarcate.
const CATEGORY_SECTIONS: {
  id: "hrep" | "hsr" | "mrep" | "drep";
  label: string;
  groupUnit?: "Bhawan" | "Mess";
  groupNames?: string[];
  emptyTitle: string;
  emptyBody: string;
}[] = [
  {
    id: "hrep",
    label: "Hostel Representatives (H-Rep)",
    groupUnit: "Bhawan",
    groupNames: HOSTEL_NAMES,
    emptyTitle: "Hostel Representative (H-Rep) Markets",
    emptyBody: "Nominations will appear here once officially declared by the Election Commission.",
  },
  {
    id: "hsr",
    label: "Hostel Sports Representatives (HSR)",
    groupUnit: "Bhawan",
    groupNames: HOSTEL_NAMES,
    emptyTitle: "Hostel Sports Representative (HSR) Markets",
    emptyBody: "Sports Representative election markets will open once candidate lists are announced.",
  },
  {
    id: "mrep",
    label: "Mess Representatives (M-Rep)",
    groupUnit: "Mess",
    groupNames: MESS_NAMES,
    emptyTitle: "Mess Representative (M-Rep) Markets",
    emptyBody: "Nominations will appear here once officially declared by the Election Commission.",
  },
  {
    id: "drep",
    label: "Day Scholar Representative (D-Rep)",
    emptyTitle: "Day Scholar Representative (D-Rep) Markets",
    emptyBody: "This market will appear here once officially declared by the Election Commission.",
  },
];

// Groups (Bhawans/Messes) beyond this many are collapsed behind "Show all"
// by default — most sections have ~9-13 groups of usually one market
// each, and rendering all of them up front on every load is the "loads
// everything at once" this replaces.
const DEFAULT_VISIBLE_GROUPS = 6;

function CategorySection({
  def,
  marketsInSection,
  expanded,
  onToggleExpand,
  searching,
}: {
  def: (typeof CATEGORY_SECTIONS)[number];
  marketsInSection: SnapshotMarket[];
  expanded: boolean;
  onToggleExpand: () => void;
  searching: boolean;
}) {
  if (marketsInSection.length === 0) {
    // While actively searching, an empty section just means no matches
    // there — showing every category's "nothing here yet" placeholder at
    // once would be noise, not signal.
    if (searching) return null;
    return (
      <section className="space-y-2">
        <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">{def.label}</h2>
        <div className="border-2 border-dashed border-white/30 p-6 text-center">
          <h3 className="font-mono text-sm font-bold uppercase text-foreground">{def.emptyTitle}</h3>
          <p className="mt-1 font-mono text-xs text-steel">{def.emptyBody}</p>
        </div>
      </section>
    );
  }

  const groups: [string, SnapshotMarket[]][] = def.groupNames
    ? Object.entries(
        marketsInSection.reduce<Record<string, SnapshotMarket[]>>((acc, m) => {
          const g = extractGroupName(m.question, def.groupNames!);
          (acc[g] ??= []).push(m);
          return acc;
        }, {})
      ).sort((a, b) => a[0].localeCompare(b[0]))
    : [["", marketsInSection]];

  const showAll = expanded || searching || groups.length <= DEFAULT_VISIBLE_GROUPS;
  const visibleGroups = showAll ? groups : groups.slice(0, DEFAULT_VISIBLE_GROUPS);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">{def.label}</h2>
        <span className="font-mono text-[11px] text-steel">
          {marketsInSection.length} market{marketsInSection.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="space-y-4">
        {visibleGroups.map(([groupName, groupMarkets]) => (
          <div key={groupName || def.id}>
            {groupName && (
              <h3 className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan">
                {groupName} {def.groupUnit}
              </h3>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {groupMarkets.map((m) => (
                <MarketCard key={m.id} market={m} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {!showAll && (
        <button
          onClick={onToggleExpand}
          className="w-full border-2 border-white/20 py-2 font-mono text-xs font-bold uppercase text-steel transition-colors hover:border-white hover:text-foreground"
        >
          Show all {groups.length} {def.groupUnit ? `${def.groupUnit}s` : ""} →
        </button>
      )}
    </section>
  );
}

export default function HomeClient({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot, error, isLoading } = useSnapshot(initialSnapshot);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const markets = useMemo(() => snapshot?.markets ?? [], [snapshot]);

  const prezMarket = markets.find((m) => m.slug === "su-president-2026");
  const gensecMarket = markets.find((m) => m.slug === "su-gensec-2026");
  const hasLiveTrack = prezMarket?.status === "open" || gensecMarket?.status === "open";

  const openMarkets = useMemo(() => markets.filter((m) => m.status === "open"), [markets]);

  const searching = searchQuery.trim().length > 0;
  const searchFilteredMarkets = useMemo(() => {
    if (!searching) return openMarkets;
    const q = searchQuery.toLowerCase();
    return openMarkets.filter((m) => {
      const matchesQuestion = m.question.toLowerCase().includes(q);
      const matchesOutcomes = m.outcomes.some((o) => o.label.toLowerCase().includes(q));
      const matchesCategory = m.category?.toLowerCase().includes(q);
      return matchesQuestion || matchesOutcomes || matchesCategory;
    });
  }, [openMarkets, searching, searchQuery]);

  const marketsBySection = useMemo(() => {
    const map: Record<string, SnapshotMarket[]> = { hrep: [], hsr: [], mrep: [], drep: [] };
    for (const m of searchFilteredMarkets) {
      const cat = getMarketCategory(m);
      if (cat in map) map[cat].push(m);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0));
    }
    return map;
  }, [searchFilteredMarkets]);

  const settledMarkets = useMemo(() => {
    return markets.filter((m) => m.status !== "open").sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0));
  }, [markets]);

  const total24hVolume = useMemo(() => {
    return markets.reduce((acc, m) => acc + (m.volume_24h ?? 0), 0);
  }, [markets]);

  const noSearchResults = searching && searchFilteredMarkets.length === 0;

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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
            <strong className="font-bold text-acid">{openMarkets.length}</strong> ACTIVE MARKETS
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
          races, always visible above the category sections below. */}
      {hasLiveTrack && (
        <section className="space-y-4 border-b-2 border-white/20 pb-6">
          <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-foreground">
            Live Markets
          </h2>
          {prezMarket && <LiveRoundSection parentMarket={prezMarket} roleTitle="SU President" />}
          {gensecMarket && <LiveRoundSection parentMarket={gensecMarket} roleTitle="SU General Secretary" />}
        </section>
      )}

      {/* Search — its own header, separate from the section headers below */}
      <div className="flex items-center gap-3 border-2 border-white/20 px-4 py-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-steel">Browse</span>
        <div className="relative max-w-xs flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SEARCH CANDIDATE, HOSTEL, OR MESS…"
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

      {/* Category Sections */}
      {noSearchResults ? (
        <div className="border-2 border-dashed border-white/30 p-8 text-center">
          <h3 className="font-mono text-sm font-bold uppercase text-foreground">No markets found</h3>
          <p className="font-mono text-xs text-steel">Try a different search term.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {CATEGORY_SECTIONS.map((def) => (
            <CategorySection
              key={def.id}
              def={def}
              marketsInSection={marketsBySection[def.id]}
              expanded={expandedSections.has(def.id)}
              onToggleExpand={() => toggleSection(def.id)}
              searching={searching}
            />
          ))}
        </div>
      )}

      {/* Settled / Resolved Markets Section */}
      {settledMarkets.length > 0 && !searching && (
        <section className="border-t-2 border-white/20 pt-6">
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

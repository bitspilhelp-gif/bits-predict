"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { useSnapshot } from "@/lib/useSnapshot";
import { fetchLiveRounds, LIVE_ROUNDS_KEY } from "@/lib/liveRounds";
import MarketCard from "@/components/MarketCard";
import FeaturedHero from "@/components/FeaturedHero";
import LiveRoundCard from "@/components/LiveRoundCard";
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
  // every HSR market first if these were in the other order.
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

type PageTab = "su" | "live" | "mrep" | "hrep" | "hsr" | "drep";

type CategoryTabDef = { id: string; label: string; emptyTitle: string; emptyBody: string };

// Rendered below FeaturedHero's two spotlight cards — every other "su"
// market (e.g. side-bet markets like manifesto races) that isn't one of
// the two headline races, which FeaturedHero renders on its own.
const SU_TAB_DEF: CategoryTabDef = {
  id: "su",
  label: "SU",
  emptyTitle: "More SU Markets",
  emptyBody: "Other Students' Union markets will appear here as they're opened.",
};

const CATEGORY_TABS: { id: "mrep" | "hrep" | "hsr" | "drep"; label: string; emptyTitle: string; emptyBody: string }[] = [
  {
    id: "mrep",
    label: "M-Rep",
    emptyTitle: "Mess Representative (M-Rep) Markets",
    emptyBody: "Nominations will appear here once officially declared by the Election Commission.",
  },
  {
    id: "hrep",
    label: "H-Rep",
    emptyTitle: "Hostel Representative (H-Rep) Markets",
    emptyBody: "Nominations will appear here once officially declared by the Election Commission.",
  },
  {
    id: "hsr",
    label: "HSR",
    emptyTitle: "Hostel Sports Representative (HSR) Markets",
    emptyBody: "Sports Representative election markets will open once candidate lists are announced.",
  },
  {
    id: "drep",
    label: "D-Rep",
    emptyTitle: "Day Scholar Representative (D-Rep) Markets",
    emptyBody: "This market will appear here once officially declared by the Election Commission.",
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

// One category tab's content: its own search bar, an open-markets grid
// ranked by 24h volume (hottest first), and a resolved sub-section if any.
function CategoryTabPanel({
  def,
  markets,
}: {
  def: CategoryTabDef;
  markets: SnapshotMarket[];
}) {
  const [search, setSearch] = useState("");

  const openMarkets = useMemo(
    () => markets.filter((m) => m.status === "open").sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0)),
    [markets]
  );
  const resolvedMarkets = useMemo(
    () => markets.filter((m) => m.status !== "open").sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0)),
    [markets]
  );

  const filteredOpen = useMemo(() => {
    if (!search.trim()) return openMarkets;
    return openMarkets.filter((m) => matchesSearch(m, search));
  }, [openMarkets, search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 border-2 border-white/20 px-4 py-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-steel">Search</span>
        <div className="relative max-w-xs flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`SEARCH ${def.label}…`}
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

      {filteredOpen.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {filteredOpen.map((m) => (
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

      {resolvedMarkets.length > 0 && !search.trim() && (
        <section className="border-t-2 border-white/20 pt-4">
          <h2 className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-steel">
            Closed &amp; Resolved
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {resolvedMarkets.map((m) => (
              <MarketCard key={m.id} market={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function HomeClient({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot, error, isLoading } = useSnapshot(initialSnapshot);
  const [activeTab, setActiveTab] = useState<PageTab>("su");

  const markets = useMemo(() => snapshot?.markets ?? [], [snapshot]);

  const prezMarket = markets.find((m) => m.slug === "su-president-2026");
  const gensecMarket = markets.find((m) => m.slug === "su-gensec-2026");
  const hasLiveTrack = prezMarket?.status === "open" || gensecMarket?.status === "open";

  const marketsByCategory = useMemo(() => {
    const map: Record<string, SnapshotMarket[]> = { su: [], mrep: [], hrep: [], hsr: [], drep: [] };
    for (const m of markets) {
      const cat = getMarketCategory(m);
      if (cat in map) map[cat].push(m);
    }
    return map;
  }, [markets]);

  // FeaturedHero already renders these two headline races as spotlight
  // cards — everything else tagged "su" (e.g. manifesto side markets)
  // lists below them so it isn't just invisible on the SU tab.
  const otherSuMarkets = useMemo(
    () => marketsByCategory.su.filter((m) => m.slug !== "su-president-2026" && m.slug !== "su-gensec-2026"),
    [marketsByCategory]
  );

  const { data: liveRounds } = useSWR(LIVE_ROUNDS_KEY, fetchLiveRounds, { refreshInterval: 3000 });
  const liveRoundCount = liveRounds?.count;

  const openMarketsCount = useMemo(
    () => markets.filter((m) => m.status === "open").length + (liveRoundCount ?? 0),
    [markets, liveRoundCount]
  );
  const total24hVolume = useMemo(() => markets.reduce((acc, m) => acc + (m.volume_24h ?? 0), 0), [markets]);

  const tabCounts = useMemo(() => {
    const counts: Record<PageTab, number> = { su: 0, live: liveRoundCount ?? 0, mrep: 0, hrep: 0, hsr: 0, drep: 0 };
    for (const m of markets) {
      if (m.status !== "open") continue;
      const cat = getMarketCategory(m);
      if (cat === "su" || cat === "mrep" || cat === "hrep" || cat === "hsr" || cat === "drep") {
        counts[cat]++;
      }
    }
    return counts;
  }, [markets, liveRoundCount]);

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

  const tabs: { id: PageTab; label: string; count: number }[] = [
    { id: "su", label: "SU", count: tabCounts.su },
    { id: "live", label: "Live", count: tabCounts.live },
    { id: "mrep", label: "M-Rep", count: tabCounts.mrep },
    { id: "hrep", label: "H-Rep", count: tabCounts.hrep },
    { id: "hsr", label: "HSR", count: tabCounts.hsr },
    { id: "drep", label: "D-Rep", count: tabCounts.drep },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <Logo size={36} className="shrink-0 text-acid" />
          <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">
            Election Markets
          </h1>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-steel">
          <span>
            <strong className="font-bold text-acid">{openMarketsCount}</strong> ACTIVE MARKETS
          </span>
          <span className="text-white/20">·</span>
          <span>
            <strong className="font-bold text-foreground">{formatPoints(total24hVolume)}</strong> PTS 24H VOL
          </span>
        </div>
      </div>

      {/* Horizontal tab switcher */}
      <div className="flex flex-wrap items-center gap-1.5 border-b-2 border-white/20 pb-3">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isLive = tab.id === "live";
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 border-2 px-3 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
                isActive
                  ? isLive
                    ? "border-crimson bg-crimson text-black"
                    : "border-acid bg-acid text-black"
                  : isLive
                  ? "border-crimson/60 text-crimson hover:border-crimson hover:text-crimson"
                  : "border-white/30 text-steel hover:border-white hover:text-foreground"
              }`}
            >
              {isLive && (
                <span className="relative flex h-1.5 w-1.5">
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping opacity-75 ${
                      isActive ? "bg-black" : "bg-crimson"
                    }`}
                  />
                  <span className={`relative inline-flex h-1.5 w-1.5 ${isActive ? "bg-black" : "bg-crimson"}`} />
                </span>
              )}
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

      {/* Tab content — only the active tab renders */}
      {activeTab === "su" && <FeaturedHero markets={markets} />}
      {activeTab === "su" && <CategoryTabPanel def={SU_TAB_DEF} markets={otherSuMarkets} />}

      {activeTab === "live" &&
        (hasLiveTrack ? (
          <section className="space-y-3">
            <p className="font-mono text-[11px] text-steel">A new round opens every 5 minutes.</p>
            <div className="grid gap-3.5 md:grid-cols-2">
              {prezMarket && <LiveRoundCard parentMarketId={prezMarket.id} roleTitle="SU President" />}
              {gensecMarket && <LiveRoundCard parentMarketId={gensecMarket.id} roleTitle="SU General Secretary" />}
            </div>
          </section>
        ) : (
          <div className="border-2 border-dashed border-white/30 p-8 text-center">
            <h3 className="font-mono text-sm font-bold uppercase text-foreground">No live rounds right now</h3>
            <p className="font-mono text-xs text-steel">Live rounds run while the SU races are open.</p>
          </div>
        ))}

      {CATEGORY_TABS.map(
        (def) =>
          activeTab === def.id && (
            <CategoryTabPanel key={def.id} def={def} markets={marketsByCategory[def.id]} />
          )
      )}
    </main>
  );
}

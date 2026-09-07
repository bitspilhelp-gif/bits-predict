import { createAdminClient } from "@/lib/supabase/admin";
import { lmsrPrice } from "@/lib/lmsr";
import type { Snapshot, SnapshotMarket, SnapshotLeaderboardEntry } from "@/lib/types";

// Stage-1 price feed (ARCHITECTURE.md §2). One request returns every
// market's prices, volume, and the leaderboard — never one request per
// market. This is queried live from Postgres and is the fallback path;
// once Stage 2 is live, `getSnapshotForSSR` below prefers the Storage CDN
// object instead, so this expensive all-profiles/all-positions query only
// runs when the CDN object is unset or unreachable.
export async function getSnapshotFromDb(): Promise<Snapshot> {
  const supabase = createAdminClient();

  const { data: markets, error: marketsErr } = await supabase
    .from("markets")
    .select("id, slug, question, description, category, status, closes_at, b")
    .neq("status", "draft");
  if (marketsErr) {
    throw new Error(marketsErr.message);
  }

  const marketIds = (markets ?? []).map((m) => m.id);
  const emptyGuard = ["00000000-0000-0000-0000-000000000000"];

  // market_volume_24h() aggregates in Postgres (one row per market) rather
  // than fetching every trade client-side — see 0014_market_volume_24h.sql
  // for why (PostgREST's 1000-row response cap silently truncated this on
  // a busy day, understating volume for every market sharing the query).
  const [{ data: outcomes }, { data: volumeRows }] = await Promise.all([
    supabase
      .from("outcomes")
      .select("id, market_id, label, ord, q")
      .in("market_id", marketIds.length ? marketIds : emptyGuard),
    supabase.rpc("market_volume_24h"),
  ]);

  const volumeByMarket = new Map<string, number>();
  for (const v of volumeRows ?? []) {
    volumeByMarket.set(v.market_id, Number(v.volume));
  }

  const outcomesByMarket = new Map<string, NonNullable<typeof outcomes>>();
  for (const o of outcomes ?? []) {
    const list = outcomesByMarket.get(o.market_id) ?? [];
    list.push(o);
    outcomesByMarket.set(o.market_id, list);
  }

  const priceByOutcome = new Map<string, number>();

  const snapshotMarkets: SnapshotMarket[] = (markets ?? []).map((m) => {
    const mOutcomes = (outcomesByMarket.get(m.id) ?? []).slice().sort((a, b) => a.ord - b.ord);
    const qVec = mOutcomes.map((o) => Number(o.q));
    const outcomesOut = mOutcomes.map((o, i) => {
      const price = lmsrPrice(qVec, m.b, i);
      priceByOutcome.set(o.id, price);
      return { id: o.id, label: o.label, price, q: Number(o.q) };
    });
    return {
      id: m.id,
      slug: m.slug,
      question: m.question,
      description: m.description,
      category: m.category,
      status: m.status,
      closes_at: m.closes_at,
      volume_24h: volumeByMarket.get(m.id) ?? 0,
      outcomes: outcomesOut,
    };
  });

  // Leaderboard: net worth = balance + sum(shares * current price),
  // computed here (server, service role) so no per-viewer DB read is ever
  // needed on the client (BUILD_SPEC.md §5, "do not compute ... in a
  // per-viewer query").
  const [{ data: profiles }, { data: positions }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, balance, is_admin, excluded_from_leaderboard"),
    supabase.from("positions").select("user_id, outcome_id, shares"),
  ]);

  const netWorthByUser = new Map<string, number>();
  for (const p of profiles ?? []) netWorthByUser.set(p.id, Number(p.balance));
  for (const pos of positions ?? []) {
    const price = priceByOutcome.get(pos.outcome_id) ?? 0;
    netWorthByUser.set(
      pos.user_id,
      (netWorthByUser.get(pos.user_id) ?? 0) + Number(pos.shares) * price
    );
  }

  const leaderboard: SnapshotLeaderboardEntry[] = (profiles ?? [])
    .filter((p) => !p.is_admin && !p.excluded_from_leaderboard)
    .map((p) => {
      let name = (p.display_name ?? "").trim();
      if (name.includes("@")) {
        name = name.split("@")[0].trim();
      }
      return {
        display_name: name || "trader",
        net_worth: netWorthByUser.get(p.id) ?? Number(p.balance),
      };
    })
    .sort((a, b) => b.net_worth - a.net_worth)
    .slice(0, 100);


  return {
    generated_at: new Date().toISOString(),
    markets: snapshotMarkets,
    leaderboard,
  };
}

// Used by server components to seed `useSnapshot`'s SWR cache via
// `fallbackData`, so the very first paint of a page already has real
// prices instead of a loading skeleton. Prefers the same Storage CDN
// object the client polls (ARCHITECTURE.md §2 Lane B) — a single cheap
// HTTP fetch — over re-deriving the snapshot from four Postgres queries
// on every server-rendered request. Falls back to the live DB query (and
// ultimately to `null`, letting the client-side fetch take over as before)
// if Stage 2 isn't configured or the CDN object isn't reachable yet.
export async function getSnapshotForSSR(): Promise<Snapshot | null> {
  const cdnUrl = process.env.NEXT_PUBLIC_SNAPSHOT_URL;
  if (cdnUrl) {
    try {
      const res = await fetch(cdnUrl, { cache: "no-store" });
      if (res.ok) return (await res.json()) as Snapshot;
    } catch {
      // Stage-2 CDN object unreachable — fall through to the live DB query.
    }
  }
  try {
    return await getSnapshotFromDb();
  } catch {
    return null;
  }
}

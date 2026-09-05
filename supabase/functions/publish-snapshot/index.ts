// Stage-2 price feed (BUILD_SPEC.md §4 Phase 6 / ARCHITECTURE.md §2 Lane B).
// Computes the snapshot object and uploads it to the public `snapshot`
// Storage bucket. Invoked either by Supabase Cron (every 2s, preferred) or
// by the debounced pg_net trigger in 0007_snapshot.sql (fallback).
//
// Deno runtime — this does NOT share a module graph with the Next.js app,
// so the LMSR price formula is duplicated from lib/lmsr.ts / the SQL in
// 0002_lmsr.sql rather than imported. Keep the three in sync; this is the
// same "mirrors the SQL, max-subtraction included" contract as lib/lmsr.ts.

import { createClient } from "jsr:@supabase/supabase-js@2";

function lmsrPrice(q: number[], b: number, idx: number): number {
  const m = Math.max(...q) / b;
  let s = 0;
  for (const x of q) s += Math.exp(x / b - m);
  return Math.exp(q[idx] / b - m) / s;
}

type MarketRow = {
  id: string;
  slug: string;
  question: string;
  description: string | null;
  category: string | null;
  status: string;
  closes_at: string;
  b: number;
};
type OutcomeRow = { id: string; market_id: string; label: string; ord: number; q: number };
type VolumeRow = { market_id: string; volume: number };
type ProfileRow = { id: string; display_name: string; balance: number };
type PositionRow = { user_id: string; outcome_id: string; shares: number };

Deno.serve(async (req) => {
  // Cheap shared-secret check — this function is invoked by Cron/pg_net,
  // not by end users, and it holds the service-role key, so it shouldn't
  // be left wide open even though its only side effect is a public write.
  const expected = Deno.env.get("SNAPSHOT_FUNCTION_SECRET");
  if (expected) {
    const auth = req.headers.get("Authorization") ?? "";
    if (auth !== `Bearer ${expected}`) {
      return new Response("unauthorized", { status: 401 });
    }
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } }
  );

  const { data: markets, error: marketsErr } = await supabase
    .from("markets")
    .select("id, slug, question, description, category, status, closes_at, b")
    .neq("status", "draft");
  if (marketsErr) {
    return new Response(JSON.stringify({ error: marketsErr.message }), { status: 500 });
  }

  const marketIds = (markets as MarketRow[] | null ?? []).map((m) => m.id);
  const guard = marketIds.length ? marketIds : ["00000000-0000-0000-0000-000000000000"];

  // market_volume_24h() aggregates in Postgres (one row per market) rather
  // than fetching every trade — see 0014_market_volume_24h.sql for why
  // (PostgREST's 1000-row response cap silently truncated the raw fetch on
  // a busy day, understating volume for every market sharing the query).
  const [{ data: outcomes }, { data: volumeRows }, { data: profiles }, { data: positions }] =
    await Promise.all([
      supabase.from("outcomes").select("id, market_id, label, ord, q").in("market_id", guard),
      supabase.rpc("market_volume_24h"),
      supabase.from("profiles").select("id, display_name, balance, is_admin, excluded_from_leaderboard"),
      supabase.from("positions").select("user_id, outcome_id, shares"),
    ]);

  const volumeByMarket = new Map<string, number>();
  for (const v of (volumeRows as VolumeRow[] | null) ?? []) {
    volumeByMarket.set(v.market_id, Number(v.volume));
  }

  const outcomesByMarket = new Map<string, OutcomeRow[]>();
  for (const o of (outcomes as OutcomeRow[] | null) ?? []) {
    const list = outcomesByMarket.get(o.market_id) ?? [];
    list.push(o);
    outcomesByMarket.set(o.market_id, list);
  }

  const priceByOutcome = new Map<string, number>();

  const snapshotMarkets = ((markets as MarketRow[] | null) ?? []).map((m) => {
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

  const netWorthByUser = new Map<string, number>();
  for (const p of (profiles as ProfileRow[] | null) ?? []) netWorthByUser.set(p.id, Number(p.balance));
  for (const pos of (positions as PositionRow[] | null) ?? []) {
    const price = priceByOutcome.get(pos.outcome_id) ?? 0;
    netWorthByUser.set(pos.user_id, (netWorthByUser.get(pos.user_id) ?? 0) + Number(pos.shares) * price);
  }

  const leaderboard = (((profiles as (ProfileRow & { is_admin?: boolean; excluded_from_leaderboard?: boolean })[] | null) ?? []))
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
    .slice(0, 20);

  const snapshot = {
    generated_at: new Date().toISOString(),
    markets: snapshotMarkets,
    leaderboard,
  };

  const body = new TextEncoder().encode(JSON.stringify(snapshot));

  const { error: uploadErr } = await supabase.storage.from("snapshot").upload("latest.json", body, {
    contentType: "application/json",
    cacheControl: "2", // seconds; Storage sends this as max-age
    upsert: true,
  });

  if (uploadErr) {
    return new Response(JSON.stringify({ error: uploadErr.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true, markets: snapshotMarkets.length }), {
    headers: { "Content-Type": "application/json" },
  });
});

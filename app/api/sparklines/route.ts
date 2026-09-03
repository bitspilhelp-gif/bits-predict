import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Same reasoning as /api/snapshot: FeaturedHero previously queried `trades`
// directly from the browser on its own 30s poll, so load scaled with
// concurrent users instead of staying flat. Caching this route means the
// whole user base shares one upstream query per window instead of one per
// open tab.
export const dynamic = "force-dynamic";

const SPARKLINE_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_MARKET_IDS = 10; // guards the .in() list against an unbounded `ids` query param
const TRADE_ROW_LIMIT = 2000; // same cap the old client-side query used

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const marketIds = (searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_MARKET_IDS);

  const headers = { "Cache-Control": "s-maxage=15, stale-while-revalidate=60" };

  if (marketIds.length === 0) {
    return NextResponse.json({ sparklines: {} }, { headers });
  }

  try {
    const supabase = createAdminClient();
    const since = new Date(Date.now() - SPARKLINE_WINDOW_MS).toISOString();
    const { data, error } = await supabase
      .from("trades")
      .select("outcome_id, price_after, created_at")
      .in("market_id", marketIds)
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(TRADE_ROW_LIMIT);
    if (error) throw new Error(error.message);

    const sparklines: Record<string, number[]> = {};
    for (const row of data ?? []) {
      (sparklines[row.outcome_id] ??= []).push(Number(row.price_after));
    }

    return NextResponse.json({ sparklines }, { headers });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

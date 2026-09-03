import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Safety cap, not a real limit (see PriceChart.tsx's own comment) — no
// single market's history should ever approach this.
const TRADE_HISTORY_LIMIT = 5000;
// PostgREST caps every response at 1000 rows regardless of .limit() —
// paginate to actually honor the cap above rather than a silent smaller one.
const PAGE_SIZE = 1000;

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ marketId: string }> }
) {
  const { marketId } = await params;
  try {
    const supabase = createAdminClient();
    const all: { id: number; outcome_id: string; shares: number; created_at: string }[] = [];
    let offset = 0;
    while (all.length < TRADE_HISTORY_LIMIT) {
      const { data, error } = await supabase
        .from("trades")
        .select("id, outcome_id, shares, created_at")
        .eq("market_id", marketId)
        .order("created_at", { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      const page = data ?? [];
      all.push(...page);
      if (page.length < PAGE_SIZE) break;
      offset += PAGE_SIZE;
    }

    return NextResponse.json(
      { trades: all.reverse() },
      { headers: { "Cache-Control": "s-maxage=4, stale-while-revalidate=16" } }
    );
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

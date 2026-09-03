import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Same reasoning as /api/snapshot: previously HomeClient and every mounted
// LiveRoundCard queried Supabase directly from the browser on independent
// polling loops (one count query + one per card), so load on Postgres/
// PostgREST scaled with concurrent users instead of staying flat. Under a
// campus-wide traffic spike this contended with everything else touching
// Supabase, including auth. Routing all three through one cached endpoint
// means the whole user base shares a single upstream query per cache
// window, same fix the snapshot pipeline already applies to market prices.
export const dynamic = "force-dynamic";

const TRACKED_SLUGS = ["su-president-2026", "su-gensec-2026"] as const;

type RoundPayload = {
  market: { id: string; slug: string; b: number; closes_at: string };
  outcomes: { id: string; label: string; ord: number; q: number }[];
} | null;

export async function GET() {
  try {
    const supabase = createAdminClient();

    const { data: parents, error: parentsErr } = await supabase
      .from("markets")
      .select("id, slug")
      .in("slug", TRACKED_SLUGS);
    if (parentsErr) throw new Error(parentsErr.message);

    const rounds: Record<string, RoundPayload> = {};

    await Promise.all(
      (parents ?? []).map(async (parent) => {
        const { data: market, error: marketErr } = await supabase
          .from("markets")
          .select("id, slug, b, closes_at")
          .eq("parent_market_id", parent.id)
          .eq("status", "open")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (marketErr) throw new Error(marketErr.message);
        if (!market) {
          rounds[parent.id] = null;
          return;
        }

        const { data: outcomes, error: outErr } = await supabase
          .from("outcomes")
          .select("id, label, ord, q")
          .eq("market_id", market.id)
          .order("ord", { ascending: true });
        if (outErr) throw new Error(outErr.message);

        rounds[parent.id] = { market, outcomes: outcomes ?? [] };
      })
    );

    const count = Object.values(rounds).filter((r) => r !== null).length;

    return NextResponse.json(
      { generated_at: new Date().toISOString(), count, rounds },
      { headers: { "Cache-Control": "s-maxage=2, stale-while-revalidate=8" } }
    );
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

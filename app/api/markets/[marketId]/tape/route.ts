import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Same reasoning as /api/sparklines: TradeTape previously queried `trades`
// directly from the browser on its own 5s poll, so load scaled with
// concurrent viewers of the same market instead of staying flat.
export const dynamic = "force-dynamic";

const TAPE_LIMIT = 20;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ marketId: string }> }
) {
  const { marketId } = await params;
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("trades")
      .select("id, shares, cost, price_after, created_at, profiles(display_name, is_admin, excluded_from_leaderboard), outcomes(label)")
      .eq("market_id", marketId)
      .order("created_at", { ascending: false })
      .limit(TAPE_LIMIT);
    if (error) throw new Error(error.message);

    const trades = (data ?? [])
      .filter((t) => {
        const p = (Array.isArray(t.profiles) ? t.profiles[0] : t.profiles) as {
          display_name?: string | null;
          is_admin?: boolean;
          excluded_from_leaderboard?: boolean;
        } | null;
        return !p?.is_admin && !p?.excluded_from_leaderboard;
      })
      .map((t) => {
        const p = (Array.isArray(t.profiles) ? t.profiles[0] : t.profiles) as { display_name?: string | null } | null;
        let name = (p?.display_name ?? "").trim();
        if (name.includes("@")) {
          name = name.split("@")[0].trim();
        }
        return {
          id: t.id,
          shares: t.shares,
          cost: t.cost,
          price_after: t.price_after,
          created_at: t.created_at,
          outcomes: t.outcomes,
          profiles: {
            display_name: name || "trader",
          },
        };
      });

    return NextResponse.json(
      { trades },
      { headers: { "Cache-Control": "s-maxage=3, stale-while-revalidate=12" } }
    );
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

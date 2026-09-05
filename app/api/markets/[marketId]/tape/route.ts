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
      .select("id, shares, cost, price_after, created_at, profiles(display_name), outcomes(label)")
      .eq("market_id", marketId)
      .order("created_at", { ascending: false })
      .limit(TAPE_LIMIT);
    if (error) throw new Error(error.message);

    const trades = (data ?? []).map((t) => {
      const p = (Array.isArray(t.profiles) ? t.profiles[0] : t.profiles) as { display_name?: string | null } | null;
      let name = (p?.display_name ?? "").trim();
      if (name.includes("@")) {
        name = name.split("@")[0].trim();
      }
      return {
        ...t,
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

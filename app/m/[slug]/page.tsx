import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getSnapshotForSSR } from "@/lib/snapshot";
import MarketDetail from "@/components/MarketDetail";
import type { Market, Outcome } from "@/lib/types";

// Fetched with the admin (service-role) client, not the user's own session:
// RLS's read_markets policy requires is_campus_user(), which is false for
// a signed-out visitor — without this, anyone not logged in would hit
// "market not found" on every market page even though the snapshot (public
// by design, see ARCHITECTURE.md §2 Lane B) already shows them the price.
// Same public-data posture as /api/snapshot, just for one market's static
// fields instead of the whole list. Drafts stay hidden either way.
export default async function MarketPage({ params }: PageProps<"/m/[slug]">) {
  const { slug } = await params;
  const admin = createAdminClient();

  const { data: market } = await admin
    .from("markets")
    .select("*")
    .eq("slug", slug)
    .neq("status", "draft")
    .maybeSingle();

  if (!market) notFound();

  const [{ data: outcomes }, initialSnapshot, initialUser] = await Promise.all([
    admin.from("outcomes").select("*").eq("market_id", market.id).order("ord"),
    getSnapshotForSSR(),
    getInitialUser(market.id),
  ]);

  return (
    <MarketDetail
      market={market as Market}
      outcomes={(outcomes ?? []) as Outcome[]}
      initialSnapshot={initialSnapshot ?? undefined}
      initialUser={initialUser}
    />
  );
}

// Seeds TradePanel's balance/holdings on first paint (same server-session
// pattern as app/layout.tsx's profile fetch) instead of a client-side
// fetch-after-hydrate waterfall. Read-only — trades themselves still go
// straight from the browser to the execute_trade RPC (ARCHITECTURE.md §2
// Lane C), this just avoids a redundant round trip for the initial render.
async function getInitialUser(marketId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userId: null, balance: null, holdings: {} };
  }

  const [{ data: profile }, { data: positions }] = await Promise.all([
    supabase.from("profiles").select("balance").eq("id", user.id).single(),
    supabase
      .from("positions")
      .select("outcome_id, shares")
      .eq("user_id", user.id)
      .eq("market_id", marketId),
  ]);

  const holdings: Record<string, number> = {};
  for (const p of positions ?? []) holdings[p.outcome_id] = Number(p.shares);

  return { userId: user.id, balance: profile ? Number(profile.balance) : null, holdings };
}

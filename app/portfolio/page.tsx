import { createClient } from "@/lib/supabase/server";
import { getSnapshotForSSR } from "@/lib/snapshot";
import PortfolioClient, { type PortfolioPosition } from "@/components/PortfolioClient";

// Server-rendered: auth, profile, and positions are fetched here with the
// user's own session cookie (same pattern as app/layout.tsx's profile
// fetch) instead of a client-side effect, so signed-in visitors get their
// portfolio on first paint with no loading flash.
export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const initialSnapshot = await getSnapshotForSSR();

  if (!user) {
    return (
      <PortfolioClient
        userId={null}
        initialDisplayName=""
        initialBalance={null}
        initialPositions={[]}
        initialSnapshot={initialSnapshot ?? undefined}
      />
    );
  }

  const [{ data: profile }, { data: positions }] = await Promise.all([
    supabase.from("profiles").select("display_name, balance").eq("id", user.id).single(),
    supabase
      .from("positions")
      .select("outcome_id, market_id, shares, markets(slug, question, status), outcomes(label)")
      .eq("user_id", user.id),
  ]);

  return (
    <PortfolioClient
      userId={user.id}
      initialDisplayName={profile?.display_name ?? ""}
      initialBalance={profile ? Number(profile.balance) : null}
      initialPositions={(positions ?? []) as unknown as PortfolioPosition[]}
      initialSnapshot={initialSnapshot ?? undefined}
      defaultEditing={edit === "1"}
    />
  );
}

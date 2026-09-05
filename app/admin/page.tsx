import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import CreateMarketForm from "@/components/admin/CreateMarketForm";
import MarketAdminCard from "@/components/admin/MarketAdminCard";
import AnnouncementForm from "@/components/admin/AnnouncementForm";
import ExcludeLeaderboardForm from "@/components/admin/ExcludeLeaderboardForm";
import type { Market, Outcome, Announcement } from "@/lib/types";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <main className="mx-auto max-w-2xl p-4 text-sm text-zinc-500">Sign in first.</main>;
  }

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) {
    return <main className="mx-auto max-w-2xl p-4 text-sm text-zinc-500">403 — admin only.</main>;
  }

  // RLS hides draft markets from everyone, admins included (0005_rls.sql
  // has no admin carve-out by design). The admin client (service role,
  // server-only) is the legitimate way to see them here, gated on the
  // is_admin check just above — same "server-side re-checking" pattern as
  // the actions in app/admin/actions.ts.
  const admin = createAdminClient();
  const [{ data: markets }, { data: outcomes }, { data: log }, { data: announcement }] = await Promise.all([
    admin.from("markets").select("*").order("created_at", { ascending: false }),
    admin.from("outcomes").select("*").order("ord"),
    admin
      .from("admin_log")
      .select("id, action, detail, created_at, market_id, profiles(display_name)")
      .order("created_at", { ascending: false })
      .limit(50),
    admin.from("announcements").select("*").eq("id", 1).single(),
  ]);

  const outcomesByMarket = new Map<string, Outcome[]>();
  for (const o of (outcomes ?? []) as Outcome[]) {
    const list = outcomesByMarket.get(o.market_id) ?? [];
    list.push(o);
    outcomesByMarket.set(o.market_id, list);
  }

  const marketsById = new Map<string, Market>();
  for (const m of (markets ?? []) as Market[]) marketsById.set(m.id, m);

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-4">
      <h1 className="text-xl font-semibold">Admin</h1>

      <CreateMarketForm />

      <AnnouncementForm initialBody={(announcement as Announcement | null)?.body ?? ""} />

      <ExcludeLeaderboardForm />

      <section>
        <h2 className="mb-3 text-sm font-medium text-zinc-500">Markets</h2>
        <div className="space-y-3">
          {(markets ?? []).map((m) => (
            <MarketAdminCard
              key={m.id}
              market={m as Market}
              outcomes={outcomesByMarket.get(m.id) ?? []}
            />
          ))}
          {(!markets || markets.length === 0) && (
            <p className="text-sm text-zinc-500">No markets yet.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-zinc-500">Admin log</h2>
        <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-900">
          {(log ?? []).map((entry) => {
            const e = entry as unknown as {
              id: number;
              action: string;
              detail: unknown;
              created_at: string;
              market_id: string | null;
              profiles: { display_name: string } | null;
            };
            const market = e.market_id ? marketsById.get(e.market_id) : undefined;
            return (
              <li key={e.id} className="py-2">
                <span className="font-medium">{e.profiles?.display_name ?? "unknown"}</span>{" "}
                <span className="text-zinc-500">{e.action}</span>{" "}
                {market && <span>· {market.question}</span>}
                <div className="text-xs text-zinc-400">{new Date(e.created_at).toLocaleString()}</div>
              </li>
            );
          })}
          {(!log || log.length === 0) && <p className="py-2 text-sm text-zinc-500">No admin actions yet.</p>}
        </ul>
      </section>
    </main>
  );
}

// "Who's leading right now?" round rollover. Runs one independent 5-minute
// round track per headline race (su-president-2026, su-gensec-2026):
// resolves the expired round via a 60s time-weighted average price (TWAP)
// of the parent market — not an instant sample, so buying up the parent's
// price right at the boundary can't cheaply rig the round — then opens the
// next one. Invoked by Supabase Cron, recommended every 1 minute; every
// step below is a no-op unless a round has actually expired, so this is
// safe to call more often than the 5-minute cadence it produces and
// self-heals past a missed/delayed tick.
//
// Deno runtime — does NOT share a module graph with the Next.js app or
// supabase/functions/publish-snapshot, so the LMSR price formula is
// duplicated here too. Keep this, lib/lmsr.ts, publish-snapshot/index.ts,
// and 0002_lmsr.sql in sync — same contract publish-snapshot/index.ts
// already documents.

import { createClient } from "jsr:@supabase/supabase-js@2";

const TRACKED_SLUGS = ["su-president-2026", "su-gensec-2026"];
const ROUND_SECONDS = 300; // 5 minutes
const TWAP_SECONDS = 60;
const ROUND_B = 500; // low relative to the parent markets' 20k-60k so a
                      // normal-sized trade visibly moves round odds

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
  status: string;
  b: number;
  closes_at: string;
};
type OutcomeRow = { id: string; ord: number; q: number };
type TradeRow = { outcome_id: string; shares: number; created_at: string };

type SupabaseClient = ReturnType<typeof createClient>;

/**
 * Time-weighted average price over the last TWAP_SECONDS before
 * `closesAtIso`, per outcome ord. Returns the winning ord.
 *
 * Two-stage rollback from *current* outcomes.q, never from genesis:
 *
 * 1. Undo every trade with created_at > windowEnd, to correct for
 *    whatever gap exists between the round actually closing and this
 *    function getting around to processing it (Cron runs on a schedule,
 *    so there's always some delay, and a busy market can trade in that
 *    gap) — without this stage, "current q" silently drifts from "q at
 *    windowEnd" and corrupts everything downstream.
 * 2. Undo trades within (windowStart, windowEnd] to reach q at
 *    windowStart, then walk them back forward accumulating price *
 *    duration — same as before.
 *
 * Deliberately NOT a full replay from genesis (q=0, summing every trade
 * ever): this project has at least one market whose outcomes.q was
 * rescaled directly in the database without matching trade rows (see
 * 0011_scale_liquidity_10x.sql) — summing raw trades from the beginning
 * silently ignores that jump and produces wildly wrong q for any market
 * that's ever had an out-of-band adjustment. Rolling back from *current*
 * state a bounded distance (never further than "since windowEnd") avoids
 * ever crossing that kind of discontinuity.
 */
async function computeTwapLeaderOrd(
  supabase: SupabaseClient,
  parent: MarketRow,
  closesAtIso: string
): Promise<number> {
  const windowEnd = new Date(closesAtIso);
  const windowStart = new Date(windowEnd.getTime() - TWAP_SECONDS * 1000);

  const { data: outcomes, error: outErr } = await supabase
    .from("outcomes")
    .select("id, ord, q")
    .eq("market_id", parent.id)
    .order("ord", { ascending: true });
  if (outErr || !outcomes || (outcomes as OutcomeRow[]).length === 0) {
    throw new Error(outErr?.message ?? "parent market has no outcomes");
  }
  const outs = outcomes as OutcomeRow[];
  const idxByOutcome = new Map(outs.map((o, i) => [o.id, i]));

  // Stage 1: current q -> q at windowEnd.
  const { data: postCloseTrades, error: postErr } = await supabase
    .from("trades")
    .select("outcome_id, shares, created_at")
    .eq("market_id", parent.id)
    .gt("created_at", windowEnd.toISOString())
    .order("created_at", { ascending: true });
  if (postErr) throw new Error(postErr.message);

  const qAtWindowEnd = outs.map((o) => Number(o.q));
  for (const t of (postCloseTrades as TradeRow[] | null) ?? []) {
    const i = idxByOutcome.get(t.outcome_id);
    if (i !== undefined) qAtWindowEnd[i] -= Number(t.shares);
  }

  // Stage 2: q at windowEnd -> q at windowStart, then replay forward.
  const { data: trades, error: tradeErr } = await supabase
    .from("trades")
    .select("outcome_id, shares, created_at")
    .eq("market_id", parent.id)
    .gt("created_at", windowStart.toISOString())
    .lte("created_at", windowEnd.toISOString())
    .order("created_at", { ascending: true });
  if (tradeErr) throw new Error(tradeErr.message);
  const trs = (trades as TradeRow[] | null) ?? [];

  const q = qAtWindowEnd.slice();
  for (const t of trs) {
    const i = idxByOutcome.get(t.outcome_id);
    if (i !== undefined) q[i] -= Number(t.shares);
  }

  const b = Number(parent.b);
  const accum = new Array(outs.length).fill(0);
  let cursor = windowStart.getTime();

  for (const t of trs) {
    const ts = new Date(t.created_at).getTime();
    const dt = ts - cursor;
    if (dt > 0) {
      for (let i = 0; i < outs.length; i++) accum[i] += lmsrPrice(q, b, i) * dt;
    }
    const i = idxByOutcome.get(t.outcome_id);
    if (i !== undefined) q[i] += Number(t.shares);
    cursor = ts;
  }
  const tail = windowEnd.getTime() - cursor;
  if (tail > 0) {
    for (let i = 0; i < outs.length; i++) accum[i] += lmsrPrice(q, b, i) * tail;
  }
  // Every accum[i] shares the same divisor (total window ms) — comparing
  // the raw sums picks the same winner as comparing true averages.

  let bestIdx = 0;
  for (let i = 1; i < outs.length; i++) if (accum[i] > accum[bestIdx]) bestIdx = i;
  return outs[bestIdx].ord;
}

function roundSlug(parentSlug: string): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "");
  return `live-round-${parentSlug}-${stamp}`;
}

async function rolloverTrack(supabase: SupabaseClient, parentSlug: string) {
  const { data: parent, error: parentErr } = await supabase
    .from("markets")
    .select("id, slug, question, status, b, closes_at")
    .eq("slug", parentSlug)
    .single();
  if (parentErr || !parent) {
    return { slug: parentSlug, action: "error", detail: parentErr?.message ?? "parent market not found" };
  }
  const parentMarket = parent as MarketRow;

  const { data: openRound } = await supabase
    .from("markets")
    .select("id, slug, question, status, b, closes_at")
    .eq("parent_market_id", parentMarket.id)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const expired = openRound && new Date((openRound as MarketRow).closes_at).getTime() <= Date.now();

  if (openRound && !expired) {
    return { slug: parentSlug, action: "waiting", closes_at: (openRound as MarketRow).closes_at };
  }

  let resolved = false;
  if (expired) {
    try {
      const winningOrd = await computeTwapLeaderOrd(supabase, parentMarket, (openRound as MarketRow).closes_at);
      const { data: roundOutcomes, error: roErr } = await supabase
        .from("outcomes")
        .select("id, ord")
        .eq("market_id", (openRound as MarketRow).id);
      if (roErr) throw new Error(roErr.message);
      const winner = ((roundOutcomes as OutcomeRow[] | null) ?? []).find((o) => o.ord === winningOrd);
      if (!winner) throw new Error(`no round outcome at ord ${winningOrd}`);

      const { error: resolveErr } = await supabase.rpc("resolve_leader_round", {
        p_market_id: (openRound as MarketRow).id,
        p_winning_outcome_id: winner.id,
      });
      if (resolveErr) throw new Error(resolveErr.message);
      resolved = true;
    } catch (e) {
      // Don't open a new round on top of a round we failed to resolve —
      // retry resolution next tick instead.
      return { slug: parentSlug, action: "resolve_failed", detail: e instanceof Error ? e.message : String(e) };
    }
  }

  if (parentMarket.status !== "open") {
    return { slug: parentSlug, action: resolved ? "resolved_parent_closed" : "parent_closed" };
  }

  const { data: parentOutcomes, error: poErr } = await supabase
    .from("outcomes")
    .select("label, ord")
    .eq("market_id", parentMarket.id)
    .order("ord", { ascending: true });
  if (poErr || !parentOutcomes || parentOutcomes.length < 2) {
    return { slug: parentSlug, action: "error", detail: poErr?.message ?? "parent market has fewer than 2 outcomes" };
  }

  const labels = (parentOutcomes as { label: string }[]).map((o) => o.label);
  const closesAt = new Date(Date.now() + ROUND_SECONDS * 1000);
  const timeLabel = closesAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

  const { data: newId, error: createErr } = await supabase.rpc("create_leader_round", {
    p_parent_market_id: parentMarket.id,
    p_question: `Who's leading "${parentMarket.question}" at ${timeLabel}?`,
    p_slug: roundSlug(parentSlug),
    p_b: ROUND_B,
    p_closes_at: closesAt.toISOString(),
    p_outcome_labels: labels,
  });
  if (createErr) {
    // 23505 = unique_violation on markets_one_open_round_per_parent
    // (0015_leader_round_single_open.sql): an overlapping invocation won
    // the race and already opened this track's next round. Not a real
    // failure — nothing to retry.
    if (createErr.code === "23505") {
      return { slug: parentSlug, action: resolved ? "resolved_race_lost" : "race_lost" };
    }
    return { slug: parentSlug, action: "create_failed", detail: createErr.message };
  }

  return { slug: parentSlug, action: resolved ? "resolved_and_created" : "created", new_market_id: newId };
}

Deno.serve(async (req) => {
  // Same cheap shared-secret pattern as publish-snapshot — this function is
  // invoked by Cron, not end users, but holds the service-role key.
  const expected = Deno.env.get("LEADER_ROUND_FUNCTION_SECRET");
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

  const results = [];
  for (const slug of TRACKED_SLUGS) {
    try {
      results.push(await rolloverTrack(supabase, slug));
    } catch (e) {
      results.push({ slug, action: "error", detail: e instanceof Error ? e.message : String(e) });
    }
  }

  return new Response(JSON.stringify({ ok: true, results }), {
    headers: { "Content-Type": "application/json" },
  });
});

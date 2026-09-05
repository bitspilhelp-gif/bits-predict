"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Admin actions live here, not as client-side `supabase.rpc()` calls,
 * because two of them (create/open a market) have no SECURITY DEFINER
 * counterpart in supabase/migrations — §3 only ships close_market,
 * resolve_market, and void_market. Market creation touches `markets`,
 * `outcomes`, *and* `admin_log`, none of which have insert policies
 * (0005_rls.sql is deliberate about that), so there is no way to do it as
 * an authenticated user directly. BUILD_SPEC.md §4 Phase 5 asks for
 * "server-side re-checking (never trust a client flag)" for admin — which
 * is exactly this shape: re-verify `is_admin` from the caller's own
 * session, then use the service-role client (server-only,
 * SUPABASE_SERVICE_ROLE_KEY) to perform the write and the admin_log entry.
 *
 * close_market / resolve_market / void_market already exist as
 * SECURITY DEFINER RPCs with their own admin check baked in — those are
 * called here too (via the caller's own session, not the service role) so
 * that check stays load-bearing, not just decorative.
 */

export type ActionResult = { ok: true } | { ok: false; error: string };

// Best-effort nudge so this action's effect (a new market, a status
// change, a resolution) shows up on the site immediately instead of
// waiting on Supabase Cron or the next unrelated trade elsewhere to
// trigger a refresh — the trade-triggered fallback in
// 0018_restore_snapshot_publish_trigger.sql only fires on `trades`
// inserts, so an admin action with zero trades attached (every market
// creation, every status change) would otherwise sit invisible until
// something else happens to fire it. A failure here doesn't fail the
// admin action itself; Cron/the trigger are still a backstop.
async function triggerSnapshotRefresh() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return;
  try {
    await fetch(`${url}/functions/v1/publish-snapshot`, { method: "POST" });
  } catch {
    // best-effort only
  }
}

async function requireAdmin(): Promise<{ userId: string } | { error: ActionResult }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: { ok: false, error: "Not signed in." } };

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) return { error: { ok: false, error: "Admin only." } };

  return { userId: user.id };
}

// Every action below is written as (..., prevState, formData) => ActionResult
// so it can be bound (for the ones taking a market id) and passed straight
// to useActionState, which is what gets the RPC's human-readable error (or
// success) back onto the admin's screen.

export async function createMarket(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const question = String(formData.get("question") ?? "").trim();
  const resolutionSource = String(formData.get("resolution_source") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const b = Number(formData.get("b") ?? 30000);
  const closesAt = String(formData.get("closes_at") ?? "");
  const outcomeLabels = formData
    .getAll("outcome_label")
    .map((v) => String(v).trim())
    .filter(Boolean);

  if (!question) return { ok: false, error: "Question is required." };
  if (!resolutionSource) return { ok: false, error: "Resolution source is required — no market ships without one." };
  if (!slug) return { ok: false, error: "Slug is required." };
  if (outcomeLabels.length < 2) return { ok: false, error: "At least two outcomes are required." };
  if (!Number.isFinite(b) || b <= 0) return { ok: false, error: "b must be a positive number." };
  if (!closesAt) return { ok: false, error: "Closing time is required." };

  const admin = createAdminClient();

  const { data: market, error: marketErr } = await admin
    .from("markets")
    .insert({
      slug,
      question,
      description: description || null,
      resolution_source: resolutionSource,
      category: category || null,
      b,
      closes_at: new Date(closesAt).toISOString(),
    })
    .select("id")
    .single();

  if (marketErr || !market) {
    return { ok: false, error: marketErr?.message ?? "Failed to create market." };
  }

  const { error: outcomesErr } = await admin.from("outcomes").insert(
    outcomeLabels.map((label, i) => ({ market_id: market.id, label, ord: i }))
  );
  if (outcomesErr) {
    // Best-effort cleanup so a failed create doesn't leave an orphan draft.
    await admin.from("markets").delete().eq("id", market.id);
    return { ok: false, error: outcomesErr.message };
  }

  await admin.from("admin_log").insert({
    actor: check.userId,
    action: "create",
    market_id: market.id,
    detail: { question, resolution_source: resolutionSource, b, outcomes: outcomeLabels },
  });

  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  return { ok: true };
}

// The four below take a market id as their first argument so the client
// component can do `useActionState(openMarket.bind(null, market.id), null)`
// — bind fixes marketId, leaving exactly the (prevState, formData) shape
// useActionState expects.

export async function openMarket(
  marketId: string,
  _prevState: ActionResult | null,
  _formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("markets")
    .update({ status: "open" })
    .eq("id", marketId)
    .eq("status", "draft")
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Market is not in draft status." };
  }

  await admin.from("admin_log").insert({ actor: check.userId, action: "open", market_id: marketId });
  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  return { ok: true };
}

export async function closeMarket(
  marketId: string,
  _prevState: ActionResult | null,
  _formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const supabase = await createClient(); // own session — close_market re-checks admin itself
  const { error } = await supabase.rpc("close_market", { p_market_id: marketId });
  if (error) return { ok: false, error: error.message };

  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  return { ok: true };
}

export async function resolveMarket(
  marketId: string,
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const outcomeId = String(formData.get("outcome_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!outcomeId) return { ok: false, error: "Pick a winning outcome." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_market", {
    p_market_id: marketId,
    p_outcome_id: outcomeId,
    p_note: note || null,
  });
  if (error) return { ok: false, error: error.message };

  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  return { ok: true };
}

// No SECURITY DEFINER RPC for this one either (same reason as createMarket:
// `announcements` has no insert/update policy by design), so it follows the
// same shape — re-check is_admin here, then write with the service-role
// client.
export async function updateAnnouncement(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const body = String(formData.get("body") ?? "").trim();
  if (body.length > 2000) return { ok: false, error: "Keep it under 2000 characters." };

  const admin = createAdminClient();
  const { error } = await admin
    .from("announcements")
    .update({ body, updated_at: new Date().toISOString(), updated_by: check.userId })
    .eq("id", 1);

  if (error) return { ok: false, error: error.message };

  await admin.from("admin_log").insert({ actor: check.userId, action: "update_announcement", detail: { body } });

  revalidatePath("/admin");
  revalidatePath("/announcements");
  return { ok: true };
}

export async function voidMarket(
  marketId: string,
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const note = String(formData.get("note") ?? "").trim();
  if (!note) return { ok: false, error: "A void needs a note — traders will ask why." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("void_market", { p_market_id: marketId, p_note: note });
  if (error) return { ok: false, error: error.message };

  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  return { ok: true };
}

export async function excludeEmailsFromLeaderboard(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const rawEmails = String(formData.get("emails") ?? "").trim();
  const emails = rawEmails
    .split(/[\n,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    return { ok: false, error: "Please provide at least one email address." };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .update({ excluded_from_leaderboard: true })
    .in("email", emails)
    .select("email");

  if (error) return { ok: false, error: error.message };

  await admin.from("admin_log").insert({
    actor: check.userId,
    action: "exclude_from_leaderboard",
    detail: { requested: emails, updated: (data ?? []).map((d) => d.email) },
  });

  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  revalidatePath("/leaderboard");
  return { ok: true };
}

export async function includeEmailsInLeaderboard(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const check = await requireAdmin();
  if ("error" in check) return check.error;

  const rawEmails = String(formData.get("emails") ?? "").trim();
  const emails = rawEmails
    .split(/[\n,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    return { ok: false, error: "Please provide at least one email address." };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .update({ excluded_from_leaderboard: false })
    .in("email", emails)
    .select("email");

  if (error) return { ok: false, error: error.message };

  await admin.from("admin_log").insert({
    actor: check.userId,
    action: "include_in_leaderboard",
    detail: { requested: emails, updated: (data ?? []).map((d) => d.email) },
  });

  await triggerSnapshotRefresh();
  revalidatePath("/admin");
  revalidatePath("/leaderboard");
  return { ok: true };
}


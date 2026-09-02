"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type UsernameActionResult =
  | { ok: true; username: string }
  | { ok: false; error: string };

export async function updateUsernameAction(
  _prevState: UsernameActionResult | null,
  formData: FormData
): Promise<UsernameActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to change your username." };
  }

  const raw = String(formData.get("username") ?? "").trim();

  // Validation
  if (!raw) {
    return { ok: false, error: "Username cannot be blank." };
  }
  if (raw.length < 3 || raw.length > 20) {
    return { ok: false, error: "Username must be between 3 and 20 characters." };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(raw)) {
    return {
      ok: false,
      error: "Username can only contain letters, numbers, and underscores (no spaces or special characters).",
    };
  }

  const admin = createAdminClient();

  // Check if another user already has this display_name (case-insensitive)
  const { data: existing, error: searchErr } = await admin
    .from("profiles")
    .select("id")
    .ilike("display_name", raw)
    .neq("id", user.id)
    .maybeSingle();

  if (searchErr) {
    return { ok: false, error: "Database error checking username availability." };
  }
  if (existing) {
    return { ok: false, error: `Username '${raw}' is already taken. Please choose another.` };
  }

  // Update profile display_name
  const { error: updateErr } = await admin
    .from("profiles")
    .update({ display_name: raw })
    .eq("id", user.id);

  if (updateErr) {
    return { ok: false, error: updateErr.message ?? "Failed to update username." };
  }

  // Revalidate paths
  revalidatePath("/portfolio");
  revalidatePath("/leaderboard");
  revalidatePath("/");

  // Trigger publish-snapshot Edge Function to refresh leaderboard
  try {
    await admin.functions.invoke("publish-snapshot");
  } catch (err) {
    console.warn("Could not trigger publish-snapshot:", err);
  }

  return { ok: true, username: raw };
}

"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

async function currentOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${h.get("host")}`;
}

/**
 * Kicks off Google sign-in restricted to the campus domain. `hd` is a UX
 * hint only (ARCHITECTURE.md §6, layer 1) — the real gate is layers 2-4:
 * the Before-User-Created hook, the profile trigger, and is_campus_user()
 * on every RLS policy and RPC.
 */
export async function signInWithGoogle() {
  const supabase = await createClient();
  const origin = await currentOrigin();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      queryParams: {
        hd: process.env.CAMPUS_DOMAIN ?? "pilani.bits-pilani.ac.in",
        prompt: "select_account",
      },
    },
  });

  if (error || !data.url) {
    redirect("/?error=auth");
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

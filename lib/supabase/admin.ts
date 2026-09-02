import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. Server-only. Used to compute the snapshot
 * (needs to read every user's positions/balance for the leaderboard, which
 * RLS otherwise scopes to `auth.uid()`). Never import this from a client
 * component, and never let SUPABASE_SERVICE_ROLE_KEY leak into a
 * NEXT_PUBLIC_ var.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

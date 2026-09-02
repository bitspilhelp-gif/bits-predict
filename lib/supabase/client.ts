import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client. Used by client components — the trade panel
 * calls `execute_trade` / `quote_trade` directly through this, no Next.js
 * route handler in between (see ARCHITECTURE.md §2, Lane C).
 *
 * Memoized as a module-level singleton: several client components
 * (TradePanel, PriceChart, ...) call `createClient()` independently, and
 * without this they'd each spin up their own GoTrueClient/auth listener
 * instead of sharing one.
 */
let client: ReturnType<typeof createBrowserClient> | undefined;

export function createClient() {
  if (!client) {
    client = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return client;
}

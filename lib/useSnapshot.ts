"use client";

import useSWR from "swr";
import type { Snapshot } from "./types";

// Exported so a successful trade can nudge this SWR key to revalidate
// early (see TradePanel.tsx) instead of waiting out the full 2.5s poll —
// low-value here specifically, since the CDN object itself is only
// rewritten on Supabase Cron's own ~2s clock, not on demand, but harmless
// and occasionally shaves a few hundred ms when the timing lines up.
export const PRIMARY_URL = process.env.NEXT_PUBLIC_SNAPSHOT_URL || "/api/snapshot";

// Deliberately no `cache: 'no-store'` here — we want the browser's normal
// HTTP cache in play so it sends If-None-Match on revalidation and Storage
// can answer with a bare 304 (BUILD_SPEC.md Phase 6 acceptance).
async function fetchSnapshot(url: string): Promise<Snapshot> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`snapshot fetch failed: ${res.status}`);
  return res.json();
}

async function fetcher(url: string): Promise<Snapshot> {
  try {
    return await fetchSnapshot(url);
  } catch (err) {
    if (url === "/api/snapshot") throw err;
    // Stage-2 CDN object unreachable — fall back to the Stage-1 route
    // handler rather than showing stale/blank prices.
    return fetchSnapshot("/api/snapshot");
  }
}

// `fallbackData`, when passed, seeds the SWR cache with a server-fetched
// snapshot (see lib/snapshot.ts) so the first paint of a page already has
// real prices instead of a loading skeleton — the client-side poll still
// takes over on the same 2.5s cadence right after.
export function useSnapshot(fallbackData?: Snapshot) {
  const { data, error, isLoading } = useSWR<Snapshot>(PRIMARY_URL, fetcher, {
    refreshInterval: 2500,
    revalidateOnFocus: true,
    dedupingInterval: 1000,
    fallbackData,
  });
  return { snapshot: data, error, isLoading };
}

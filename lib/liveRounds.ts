export type LiveRoundOutcome = { id: string; label: string; ord: number; q: number };
export type LiveRoundMarket = { id: string; slug: string; b: number; closes_at: string };
export type LiveRound = { market: LiveRoundMarket; outcomes: LiveRoundOutcome[] } | null;

export type LiveRoundsResponse = {
  generated_at: string;
  count: number;
  rounds: Record<string, LiveRound>;
};

// Shared SWR key: HomeClient's count and every mounted LiveRoundCard hit
// this same key, so SWR dedupes them into one in-flight request per
// interval instead of one per consumer — on top of the route's own
// Cache-Control, which dedupes across browsers/users too.
export const LIVE_ROUNDS_KEY = "live-rounds";

export async function fetchLiveRounds(): Promise<LiveRoundsResponse> {
  const res = await fetch("/api/live-rounds");
  if (!res.ok) throw new Error(`live-rounds fetch failed: ${res.status}`);
  return res.json();
}

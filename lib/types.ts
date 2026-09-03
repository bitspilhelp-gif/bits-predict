export type MarketStatus = "draft" | "open" | "closed" | "resolved" | "void";

export type Profile = {
  id: string;
  email: string;
  bits_id: string;
  display_name: string;
  avatar_url: string | null;
  balance: number;
  is_admin: boolean;
  created_at: string;
};

export type Outcome = {
  id: string;
  market_id: string;
  label: string;
  ord: number;
  q: number;
};

export type Market = {
  id: string;
  slug: string;
  question: string;
  description: string | null;
  resolution_source: string;
  category: string | null;
  status: MarketStatus;
  b: number;
  opens_at: string;
  closes_at: string;
  resolved_outcome_id: string | null;
  resolution_note: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
  /** Set only on Live Round markets — the headline race this round tracks. */
  parent_market_id: string | null;
};

export type Announcement = {
  id: number;
  body: string;
  updated_at: string;
  updated_by: string | null;
};

export type Trade = {
  id: number;
  user_id: string;
  market_id: string;
  outcome_id: string;
  shares: number;
  cost: number;
  price_before: number;
  price_after: number;
  balance_after: number;
  created_at: string;
};

// Snapshot shape published by supabase/functions/publish-snapshot (Phase 6)
// and mirrored by /api/snapshot (Stage-1 fallback). See BUILD_SPEC.md §4.6.
export type SnapshotOutcome = {
  id: string;
  label: string;
  price: number;
  q: number;
};

export type SnapshotMarket = {
  id: string;
  slug: string;
  question: string;
  description: string | null;
  category: string | null;
  status: MarketStatus;
  closes_at: string;
  volume_24h: number;
  outcomes: SnapshotOutcome[];
};

export type SnapshotLeaderboardEntry = {
  display_name: string;
  net_worth: number;
};

export type Snapshot = {
  generated_at: string;
  markets: SnapshotMarket[];
  leaderboard: SnapshotLeaderboardEntry[];
};

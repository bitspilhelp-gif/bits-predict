-- Rebuilds every balance from scratch (1000-point starting grant, minus net
-- trading cost, plus resolution payouts, plus void refunds) and diffs it
-- against profiles.balance. Must return zero rows. Run hourly on election
-- day (BUILD_SPEC.md §4 Phase 7 / ARCHITECTURE.md §10).
--
-- Payouts and refunds are not stored in a separate ledger table — they're
-- fully reconstructable from `trades` + `markets`, which is what this does:
--   * resolved market: a user's payout is their final position in the
--     winning outcome, i.e. sum(trades.shares) for that user+outcome
--     (positions.shares itself is exactly this sum, but positions rows for
--     a resolved market are deleted by resolve_market, so this recomputes
--     it from the immutable trades tape instead of relying on that).
--   * void market: a user is refunded exactly sum(trades.cost) for that
--     user+market (undoing their net spend on it — void_market refunds at
--     cost, never at the last traded price, and this mirrors that).

with payouts as (
  select t.user_id, sum(t.shares) as payout
  from trades t
  join markets m on m.id = t.market_id
  where m.status = 'resolved' and t.outcome_id = m.resolved_outcome_id
  group by t.user_id
),
refunds as (
  select t.user_id, sum(t.cost) as refund
  from trades t
  join markets m on m.id = t.market_id
  where m.status = 'void'
  group by t.user_id
),
net_trading as (
  select user_id, sum(cost) as net_cost
  from trades
  group by user_id
),
expected as (
  select
    p.id,
    10000
      - coalesce(nt.net_cost, 0)
      + coalesce(po.payout, 0)
      + coalesce(rf.refund, 0) as expected_balance
  from profiles p
  left join net_trading nt on nt.user_id = p.id
  left join payouts po on po.user_id = p.id
  left join refunds rf on rf.user_id = p.id
)
select
  p.id,
  p.display_name,
  p.balance as actual_balance,
  e.expected_balance,
  p.balance - e.expected_balance as drift
from profiles p
join expected e on e.id = p.id
where abs(p.balance - e.expected_balance) > 0.01
order by abs(p.balance - e.expected_balance) desc;

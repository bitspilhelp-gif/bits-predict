-- 0015_leader_round_single_open.sql
-- rollover-leader-round's "is there already an open round for this parent?"
-- check (SELECT ... WHERE status='open' ORDER BY created_at DESC LIMIT 1)
-- is a check-then-insert with no lock between the two steps. Under
-- overlapping/concurrent invocations of the Edge Function (e.g. Supabase
-- Cron overlapping a slow run), two invocations can both see "not expired,
-- skip" fail to apply and both insert a new round, leaving an earlier round
-- permanently open (it stops being the "latest" row the function ever looks
-- at again). Observed in production 2026-09-03: su-president-2026 had two
-- simultaneously "open" Live Round rows, inflating the live-market count by
-- one. A partial unique index turns that race into a constraint violation
-- instead of a silently duplicated open round.
create unique index if not exists markets_one_open_round_per_parent
  on public.markets (parent_market_id)
  where status = 'open' and category = 'Live Round';

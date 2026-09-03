-- 0014_market_volume_24h.sql
-- The 24h-volume calculation in lib/snapshot.ts, publish-snapshot/index.ts,
-- and scripts/seed-markets.ts all fetched every trade in the last 24h
-- across every market and summed client-side, unbounded and unordered —
-- PostgREST caps each response at 1000 rows regardless of .limit(), so on
-- a busy day (confirmed live: one market alone had 22,401 trades in 24h)
-- that silently truncates and understates volume for every market sharing
-- the same query. Aggregating in Postgres instead returns one row per
-- market (at most ~40 rows) no matter how many underlying trades exist.
create or replace function public.market_volume_24h()
returns table(market_id uuid, volume numeric)
language sql stable as $$
  select trades.market_id, sum(abs(trades.cost))::numeric as volume
  from trades
  where trades.created_at >= now() - interval '24 hours'
  group by trades.market_id;
$$;

grant execute on function public.market_volume_24h() to service_role;

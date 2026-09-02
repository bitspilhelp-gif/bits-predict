-- 0011_scale_liquidity_10x.sql
-- Scales LMSR liquidity 10x on all deployed markets (b: 2000-6000 -> 20000-60000).
--
-- Multiplying b and each outcome's accumulated q by the same factor leaves
-- every current price unchanged, since price is a function of q/b only —
-- this is a liquidity increase for future trades, not a price reset.

update public.outcomes o
set q = q * 10
from public.markets m
where o.market_id = m.id and m.status <> 'draft';

update public.markets
set b = b * 10
where status <> 'draft';

alter table public.markets alter column b set default 30000;

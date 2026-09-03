-- 0016_drop_live_rounds.sql
-- Removes the "live round" feature entirely: purges all historical data it
-- created (markets/outcomes/trades/positions tagged category='Live Round'),
-- drops the schema 0013_leader_rounds.sql / 0015_leader_round_single_open.sql
-- added, and restores block_f2026_su_exec_trades() to its pre-0013 form
-- (0010's version) since the parent_market_id column that join depended on
-- is being dropped.
--
-- Apply only after the rollover-leader-round Cron schedule is disabled.
--
-- Delete order matters: markets.resolved_outcome_id -> outcomes(id) has no
-- ON DELETE CASCADE, and every resolved round market has that column set to
-- one of its own outcomes. Deleting outcomes before markets would violate
-- that FK on nearly every row. Deleting trades first (no cascade from
-- markets), then markets directly, lets ON DELETE CASCADE handle outcomes
-- and positions correctly and in the right order automatically.

delete from public.trades
 where market_id in (select id from public.markets where category = 'Live Round');

update public.admin_log
   set market_id = null
 where market_id in (select id from public.markets where category = 'Live Round');

-- Cascades to outcomes (market_id) and positions (market_id, outcome_id).
delete from public.markets where category = 'Live Round';

drop index if exists public.markets_one_open_round_per_parent;
drop index if exists public.markets_parent_market_id_status_idx;

drop function if exists public.resolve_leader_round(uuid, uuid);
drop function if exists public.create_leader_round(uuid, text, text, numeric, timestamptz, text[]);

-- Reverts to 0010_f2026_su_exec_restriction.sql's original body verbatim
-- (no parent_market_id join) — this is a live BEFORE INSERT trigger on
-- trades (trg_block_f2026_su_exec_trades, still installed from 0010), so
-- only the function body changes, in place.
create or replace function public.block_f2026_su_exec_trades()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_slug  text;
  v_email text;
begin
  select slug into v_slug from public.markets where id = new.market_id;

  if v_slug in ('su-president-2026', 'su-gensec-2026') then
    select email into v_email from public.profiles where id = new.user_id;
    if v_email like 'f2026%' then
      raise exception 'f2026 accounts cannot trade in SU Executive markets' using errcode = '42501';
    end if;
  end if;

  return new;
end $$;

-- Dropping the column auto-drops the self-referencing FK and any index on
-- it (belt-and-suspenders with the explicit drops above).
alter table public.markets drop column if exists parent_market_id;
